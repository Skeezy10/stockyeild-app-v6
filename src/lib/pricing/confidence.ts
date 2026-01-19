// ============================================
// CONFIDENCE SCORE CALCULATOR
// ============================================

import { PricePoint, Region, Category } from '../types';
import { CONFIDENCE_WEIGHTS, FRESHNESS_THRESHOLDS } from '../constants';
import { differenceInHours } from 'date-fns';

/**
 * Calculate confidence score for a price point
 * Score from 0-100 based on:
 * - Recency (how fresh is the data)
 * - Volatility (lower = higher confidence)
 * - Completeness (how much context data we have)
 */
export function calculateConfidence(
  price: PricePoint,
  historicalPrices: PricePoint[] = [],
  now: Date = new Date()
): number {
  const recencyScore = calculateRecencyScore(price.date, now);
  const volatilityScore = calculateVolatilityScore(price, historicalPrices);
  const completenessScore = calculateCompletenessScore(price, historicalPrices);
  
  const weighted = 
    recencyScore * CONFIDENCE_WEIGHTS.recency +
    volatilityScore * CONFIDENCE_WEIGHTS.volatility +
    completenessScore * CONFIDENCE_WEIGHTS.completeness;
  
  return Math.round(Math.min(100, Math.max(0, weighted)));
}

/**
 * Calculate recency score (0-100)
 * Fresh data = high score, stale data = low score
 */
export function calculateRecencyScore(priceDate: Date, now: Date = new Date()): number {
  const hoursOld = differenceInHours(now, priceDate);
  
  if (hoursOld <= FRESHNESS_THRESHOLDS.live) {
    // Very fresh: 90-100
    return 100 - (hoursOld / FRESHNESS_THRESHOLDS.live) * 10;
  }
  
  if (hoursOld <= FRESHNESS_THRESHOLDS.recent) {
    // Recent: 60-90
    const range = FRESHNESS_THRESHOLDS.recent - FRESHNESS_THRESHOLDS.live;
    const position = hoursOld - FRESHNESS_THRESHOLDS.live;
    return 90 - (position / range) * 30;
  }
  
  if (hoursOld <= FRESHNESS_THRESHOLDS.stale) {
    // Getting stale: 30-60
    const range = FRESHNESS_THRESHOLDS.stale - FRESHNESS_THRESHOLDS.recent;
    const position = hoursOld - FRESHNESS_THRESHOLDS.recent;
    return 60 - (position / range) * 30;
  }
  
  // Very stale: 0-30
  return Math.max(0, 30 - ((hoursOld - FRESHNESS_THRESHOLDS.stale) / 24) * 5);
}

/**
 * Calculate volatility score (0-100)
 * Low volatility = high score, high volatility = low score
 */
export function calculateVolatilityScore(
  price: PricePoint,
  historicalPrices: PricePoint[]
): number {
  // Filter to same region/category/channel
  const relevant = historicalPrices.filter(
    p => p.region === price.region && 
         p.category === price.category && 
         p.channel === price.channel
  );
  
  if (relevant.length < 5) {
    // Not enough history, assume medium confidence
    return 60;
  }
  
  // Calculate coefficient of variation (CV)
  const prices = relevant.map(p => p.effectivePrice);
  const mean = prices.reduce((a, b) => a + b, 0) / prices.length;
  const variance = prices.reduce((sum, p) => sum + Math.pow(p - mean, 2), 0) / prices.length;
  const stdDev = Math.sqrt(variance);
  const cv = (stdDev / mean) * 100; // CV as percentage
  
  // Convert CV to score: lower CV = higher score
  // Typical meat market CV is 3-8%
  if (cv <= 2) return 100;
  if (cv <= 4) return 85;
  if (cv <= 6) return 70;
  if (cv <= 8) return 55;
  if (cv <= 10) return 40;
  return 25;
}

/**
 * Calculate completeness score (0-100)
 * More data points and coverage = higher score
 */
export function calculateCompletenessScore(
  price: PricePoint,
  historicalPrices: PricePoint[]
): number {
  let score = 50; // Base score
  
  // Bonus for having historical data
  const sameChannelHistory = historicalPrices.filter(
    p => p.region === price.region && 
         p.category === price.category && 
         p.channel === price.channel
  );
  
  if (sameChannelHistory.length >= 30) score += 20;
  else if (sameChannelHistory.length >= 14) score += 15;
  else if (sameChannelHistory.length >= 7) score += 10;
  else if (sameChannelHistory.length >= 3) score += 5;
  
  // Bonus for having multiple channels for same region/category
  const channels = new Set(
    historicalPrices
      .filter(p => p.region === price.region && p.category === price.category)
      .map(p => p.channel)
  );
  
  if (channels.size >= 3) score += 15;
  else if (channels.size >= 2) score += 10;
  
  // Bonus for having metadata (more complete record)
  if (price.metadata && Object.keys(price.metadata).length > 0) {
    score += 10;
  }
  
  // Bonus for known source
  if (price.source && price.source !== 'unknown') {
    score += 5;
  }
  
  return Math.min(100, score);
}

/**
 * Get data freshness label
 */
export function getDataFreshness(date: Date, now: Date = new Date()): 'live' | 'recent' | 'stale' {
  const hoursOld = differenceInHours(now, date);
  
  if (hoursOld <= FRESHNESS_THRESHOLDS.live) return 'live';
  if (hoursOld <= FRESHNESS_THRESHOLDS.recent) return 'recent';
  return 'stale';
}

/**
 * Calculate overall data freshness for a set of prices
 */
export function getOverallFreshness(prices: PricePoint[]): 'live' | 'recent' | 'stale' {
  if (prices.length === 0) return 'stale';
  
  const now = new Date();
  const freshnesses = prices.map(p => getDataFreshness(p.date, now));
  
  // Return the "worst" freshness
  if (freshnesses.includes('stale')) return 'stale';
  if (freshnesses.includes('recent')) return 'recent';
  return 'live';
}
