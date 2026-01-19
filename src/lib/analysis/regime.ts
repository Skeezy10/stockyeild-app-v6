// ============================================
// MARKET REGIME DETECTION
// ============================================

import { RegimeState, RegimeType, RegimeIndicator, PricePoint } from '../types';
import { REGIME_DESCRIPTIONS } from '../constants';
import { percentChange } from '../utils';
import { subDays } from 'date-fns';

/**
 * Detect the current market regime based on available indicators
 */
export function detectRegime(
  currentPrices: PricePoint[],
  historicalPrices: PricePoint[],
  externalIndicators?: ExternalIndicators
): RegimeState {
  const indicators = calculateIndicators(currentPrices, historicalPrices, externalIndicators);
  
  // Score each regime type
  const scores: Record<RegimeType, number> = {
    supply_driven: 0,
    demand_driven: 0,
    fx_driven: 0,
    liquidity_driven: 0,
    shock_driven: 0,
    neutral: 50, // Base score for neutral
  };
  
  // Analyze indicators to determine regime
  for (const indicator of indicators) {
    // Supply-driven signals
    if (indicator.name === 'price_trend') {
      if (indicator.change < -3) {
        scores.supply_driven += 30; // Falling prices suggest oversupply
      } else if (indicator.change > 3) {
        scores.demand_driven += 30; // Rising prices suggest strong demand
      }
    }
    
    // Volume/liquidity signals
    if (indicator.name === 'volume_change') {
      if (indicator.change < -20) {
        scores.liquidity_driven += 40; // Low volumes
      }
    }
    
    // Volatility signals
    if (indicator.name === 'volatility') {
      if (indicator.value > 8) {
        scores.shock_driven += 35; // High volatility suggests shock event
      }
    }
    
    // Regional divergence
    if (indicator.name === 'regional_spread') {
      if (indicator.value > 50) {
        scores.supply_driven += 20; // Large regional differences suggest supply issues
      }
    }
    
    // FX signals (if available)
    if (indicator.name === 'aud_usd_change' && externalIndicators?.audUsdChange) {
      if (Math.abs(externalIndicators.audUsdChange) > 2) {
        scores.fx_driven += 45;
      }
    }
  }
  
  // Find the dominant regime
  let dominantRegime: RegimeType = 'neutral';
  let maxScore = scores.neutral;
  
  for (const [regime, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxScore = score;
      dominantRegime = regime as RegimeType;
    }
  }
  
  // Calculate confidence based on how dominant the signal is
  const confidence = Math.min(95, Math.round((maxScore / 100) * 100));
  
  return {
    current: dominantRegime,
    confidence,
    indicators,
    since: estimateRegimeStart(historicalPrices, dominantRegime),
    description: REGIME_DESCRIPTIONS[dominantRegime]?.buyerImplication ?? 'Market conditions normal',
  };
}

/**
 * Calculate market indicators from price data
 */
export function calculateIndicators(
  currentPrices: PricePoint[],
  historicalPrices: PricePoint[],
  externalIndicators?: ExternalIndicators
): RegimeIndicator[] {
  const indicators: RegimeIndicator[] = [];
  const now = new Date();
  
  // Calculate average current price
  const currentAvg = calculateAverage(currentPrices.map(p => p.effectivePrice));
  
  // Calculate 7-day ago average
  const weekAgo = subDays(now, 7);
  const weekAgoPrices = historicalPrices.filter(p => {
    const diff = Math.abs(p.date.getTime() - weekAgo.getTime());
    return diff < 24 * 60 * 60 * 1000; // Within 1 day
  });
  const weekAgoAvg = calculateAverage(weekAgoPrices.map(p => p.effectivePrice));
  
  // Price trend indicator
  const priceChange = weekAgoAvg > 0 ? percentChange(currentAvg, weekAgoAvg) : 0;
  indicators.push({
    name: 'price_trend',
    value: currentAvg,
    change: priceChange,
    direction: priceChange > 0.5 ? 'up' : priceChange < -0.5 ? 'down' : 'flat',
    impact: priceChange > 0 ? 'bullish' : priceChange < 0 ? 'bearish' : 'neutral',
  });
  
  // Volatility indicator
  const recentPrices = historicalPrices
    .filter(p => p.date >= subDays(now, 14))
    .map(p => p.effectivePrice);
  const volatility = calculateVolatility(recentPrices);
  indicators.push({
    name: 'volatility',
    value: volatility,
    change: 0,
    direction: 'flat',
    impact: volatility > 6 ? 'bearish' : 'neutral',
  });
  
  // Regional spread indicator
  const regionalSpread = calculateRegionalSpread(currentPrices);
  indicators.push({
    name: 'regional_spread',
    value: regionalSpread,
    change: 0,
    direction: 'flat',
    impact: regionalSpread > 40 ? 'bearish' : 'neutral',
  });
  
  // Channel basis indicator
  const avgBasis = calculateAverageBasis(currentPrices);
  indicators.push({
    name: 'grid_basis',
    value: avgBasis,
    change: 0,
    direction: avgBasis > 5 ? 'up' : avgBasis < -5 ? 'down' : 'flat',
    impact: avgBasis > 10 ? 'bullish' : avgBasis < -10 ? 'bearish' : 'neutral',
  });
  
  // Add FX indicator if available (new format)
  if (externalIndicators?.fx) {
    indicators.push({
      name: 'aud_usd_change',
      value: externalIndicators.fx.rate,
      change: externalIndicators.fx.changePct,
      direction: externalIndicators.fx.changePct > 0 ? 'up' : externalIndicators.fx.changePct < 0 ? 'down' : 'flat',
      // For buyers: weak AUD = more export competition = higher prices = bearish
      impact: externalIndicators.fx.changePct < -1 ? 'bearish' : 
              externalIndicators.fx.changePct > 1 ? 'bullish' : 'neutral',
    });
  }
  // Legacy AUD/USD handling
  else if (externalIndicators?.audUsdChange !== undefined) {
    indicators.push({
      name: 'aud_usd_change',
      value: externalIndicators.audUsd ?? 0.65,
      change: externalIndicators.audUsdChange,
      direction: externalIndicators.audUsdChange > 0 ? 'up' : 'down',
      impact: externalIndicators.audUsdChange < -1 ? 'bearish' : 'neutral',
    });
  }
  
  // Add supply pressure indicator from weather/drought
  if (externalIndicators?.supplySignals) {
    const signals = Object.values(externalIndicators.supplySignals);
    if (signals.length > 0) {
      const avgScore = signals.reduce((sum, s) => sum + s.score, 0) / signals.length;
      const dominantPressure = signals.filter(s => s.pressure === 'high_supply').length > signals.length / 2
        ? 'high_supply'
        : signals.filter(s => s.pressure === 'tight_supply' || s.pressure === 'very_tight').length > signals.length / 2
        ? 'tight_supply'
        : 'normal';
      
      indicators.push({
        name: 'supply_pressure',
        value: avgScore,
        change: 0,
        direction: avgScore < -20 ? 'down' : avgScore > 20 ? 'up' : 'flat',
        // For buyers: high supply (negative score) = lower prices = bullish
        impact: avgScore < -30 ? 'bullish' : avgScore > 30 ? 'bearish' : 'neutral',
      });
    }
  }
  
  return indicators;
}

/**
 * Estimate when the current regime started
 */
function estimateRegimeStart(
  historicalPrices: PricePoint[],
  currentRegime: RegimeType
): Date {
  // Simple heuristic: look for significant price trend change
  const now = new Date();
  
  // Default to 7 days ago if we can't determine
  return subDays(now, 7);
}

/**
 * Calculate average of array
 */
function calculateAverage(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/**
 * Calculate standard deviation as volatility proxy
 */
function calculateVolatility(prices: number[]): number {
  if (prices.length < 2) return 0;
  
  const mean = calculateAverage(prices);
  const variance = prices.reduce((sum, p) => sum + Math.pow(p - mean, 2), 0) / prices.length;
  const stdDev = Math.sqrt(variance);
  
  // Return as percentage of mean
  return (stdDev / mean) * 100;
}

/**
 * Calculate spread between highest and lowest regional prices
 */
function calculateRegionalSpread(prices: PricePoint[]): number {
  if (prices.length < 2) return 0;
  
  const effectivePrices = prices.map(p => p.effectivePrice);
  const max = Math.max(...effectivePrices);
  const min = Math.min(...effectivePrices);
  
  return max - min;
}

/**
 * Calculate average basis (grid - saleyard) across all prices
 */
function calculateAverageBasis(prices: PricePoint[]): number {
  const gridPrices = prices.filter(p => p.channel === 'grid');
  const saleyardPrices = prices.filter(p => p.channel === 'saleyard');
  
  if (gridPrices.length === 0 || saleyardPrices.length === 0) return 0;
  
  const avgGrid = calculateAverage(gridPrices.map(p => p.effectivePrice));
  const avgSaleyard = calculateAverage(saleyardPrices.map(p => p.effectivePrice));
  
  return avgGrid - avgSaleyard;
}

/**
 * External indicators that might be fetched from other sources
 */
export interface ExternalIndicators {
  // FX data
  fx?: {
    rate: number;       // AUD/USD rate
    changePct: number;  // 24h change %
  };
  
  // Supply signals from weather/drought
  supplySignals?: Record<string, {
    pressure: string;   // 'high_supply' | 'normal' | 'tight_supply' | 'very_tight'
    score: number;      // -100 to +100
    factors: string[];
  }>;
  
  // Legacy fields (kept for compatibility)
  audUsd?: number;
  audUsdChange?: number;
  cattleOnFeed?: number;
  cattleOnFeedChange?: number;
  exportVolume?: number;
  exportVolumeChange?: number;
}

/**
 * Get regime display color
 */
export function getRegimeColor(regime: RegimeType): string {
  return REGIME_DESCRIPTIONS[regime]?.color ?? '#6b7280';
}

/**
 * Get regime display title
 */
export function getRegimeTitle(regime: RegimeType): string {
  return REGIME_DESCRIPTIONS[regime]?.title ?? 'Unknown';
}
