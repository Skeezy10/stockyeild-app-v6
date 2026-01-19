// ============================================
// SUGGESTED MOVES GENERATOR - FIX 3
// Every region/category MUST have a suggested move
// ============================================

import {
  SuggestedMove,
  MoveAction,
  Region,
  Category,
  ChannelComparison,
  PricePoint,
  RegimeState,
  CoverageState,
  RealityAdjustment,
  DataProvenance,
  PriceBreakdown,
} from '../types';
import { REGIONS, CATEGORIES } from '../constants';
import { createProvenance } from '../pricing/calculator';

/**
 * Generate suggested moves for all regions and categories
 */
export function generateSuggestedMoves(
  comparisons: ChannelComparison[],
  currentPrices: PricePoint[],
  historicalPrices: PricePoint[],
  regime: RegimeState,
  coverage?: CoverageState
): SuggestedMove[] {
  const moves: SuggestedMove[] = [];
  
  for (const region of REGIONS) {
    for (const category of CATEGORIES) {
      const move = generateMoveForRegionCategory(
        region,
        category,
        comparisons,
        currentPrices,
        historicalPrices,
        regime,
        coverage
      );
      moves.push(move);
    }
  }
  
  return moves;
}

/**
 * Generate move for a specific region/category
 */
function generateMoveForRegionCategory(
  region: Region,
  category: Category,
  comparisons: ChannelComparison[],
  currentPrices: PricePoint[],
  historicalPrices: PricePoint[],
  regime: RegimeState,
  coverage?: CoverageState
): SuggestedMove {
  // Find the comparison for this region/category
  const comparison = comparisons.find(
    c => c.region === region && c.category === category
  );
  
  // Find current prices for this region/category
  const prices = currentPrices.filter(
    p => p.region === region && p.category === category
  );
  
  // Find historical prices (7 days ago)
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const historicalAvg = calculateHistoricalAvg(historicalPrices, region, category, weekAgo);
  
  // Get best current price
  const bestPrice = prices.length > 0 
    ? prices.reduce((min, p) => p.effectivePrice < min.effectivePrice ? p : min)
    : null;
  
  // Calculate price change
  const currentAvg = prices.length > 0
    ? prices.reduce((sum, p) => sum + p.effectivePrice, 0) / prices.length
    : 0;
  
  const priceChange = historicalAvg > 0 
    ? ((currentAvg - historicalAvg) / historicalAvg) * 100 
    : 0;
  
  // Determine base action and magnitude
  let action: MoveAction;
  let magnitude: { min: number; max: number };
  let reasons: string[] = [];
  
  // Decision logic
  if (priceChange < -3) {
    // Prices falling - hold or lower bids
    action = 'lower';
    magnitude = { min: Math.round(priceChange), max: Math.round(priceChange * 0.5) };
    reasons.push(`Prices down ${Math.abs(priceChange).toFixed(1)}% vs last week`);
  } else if (priceChange > 3) {
    // Prices rising - may need to raise bids
    action = 'raise';
    magnitude = { min: Math.round(priceChange * 0.5), max: Math.round(priceChange) };
    reasons.push(`Prices up ${priceChange.toFixed(1)}% vs last week`);
  } else {
    // Prices stable
    action = 'hold';
    magnitude = { min: -2, max: 2 };
    reasons.push('Prices stable within normal range');
  }
  
  // Add regime reason
  if (regime.current === 'supply_driven') {
    if (action !== 'lower') action = 'hold';
    reasons.push('High supply — market favours buyers');
  } else if (regime.current === 'demand_driven') {
    if (action !== 'raise') action = 'hold';
    reasons.push('Strong demand — may need to compete');
  } else if (regime.current === 'shock_driven') {
    action = 'hold';
    reasons.push('Market disruption — wait for clarity');
  }
  
  // Add channel opportunity reason
  if (comparison && comparison.recommendation.savingsVsGrid > 5) {
    const channel = comparison.recommendation.preferredChannel;
    reasons.push(`${channel} offers ${comparison.recommendation.savingsVsGrid.toFixed(0)}c saving vs grid`);
  }
  
  // Limit to 3 reasons
  reasons = reasons.slice(0, 3);
  
  // Calculate confidence
  let confidence = bestPrice?.confidence || 50;
  
  // Degrade confidence for WA/NT
  if (region === 'WA' || region === 'NT') {
    confidence = Math.min(confidence, 60);
  }
  
  // Degrade confidence if data is stale
  const latestPrice = prices[0];
  if (latestPrice?.provenance?.isStale) {
    confidence = Math.max(30, confidence * 0.7);
  }
  
  // Apply reality layer adjustments
  let realityAdjustment: RealityAdjustment | undefined;
  if (coverage) {
    const adjusted = applyRealityLayer(action, magnitude, confidence, coverage);
    action = adjusted.action;
    magnitude = adjusted.magnitude;
    confidence = adjusted.confidence;
    realityAdjustment = adjusted.adjustment;
  }
  
  // Build provenance
  const provenance: DataProvenance = latestPrice?.provenance || createProvenance(
    'No data',
    'fallback',
    new Date(),
    30
  );
  
  // Build breakdown
  const breakdown: PriceBreakdown = latestPrice?.breakdown || {
    basePrice: 0,
    freightAdjustment: 0,
    conversionFactor: 1,
    effectivePrice: 0,
    assumptions: { freightRate: 0, distance: 0 },
    sanityCheck: { isNormal: false, warning: 'No price data available' },
  };
  
  // Add confidence note
  let confidenceNote: string | undefined;
  if (confidence < 50) {
    confidenceNote = `Low confidence: ${region === 'WA' || region === 'NT' ? 'Remote region signal-only data' : 'Limited data available'}`;
  } else if (provenance.isFallback) {
    confidenceNote = 'Using fallback data — verify before acting';
  }
  
  return {
    region,
    category,
    action,
    magnitude,
    reasons,
    confidence,
    confidenceNote,
    provenance,
    priceBreakdown: breakdown,
  };
}

/**
 * Apply reality layer (FIX 2)
 */
function applyRealityLayer(
  originalAction: MoveAction,
  originalMagnitude: { min: number; max: number },
  originalConfidence: number,
  coverage: CoverageState
): {
  action: MoveAction;
  magnitude: { min: number; max: number };
  confidence: number;
  adjustment?: RealityAdjustment;
} {
  let action = originalAction;
  let magnitude = { ...originalMagnitude };
  let confidence = originalConfidence;
  
  const adjustment: RealityAdjustment = {
    originalAction,
    adjustedAction: action,
    originalMagnitude,
    adjustedMagnitude: magnitude,
    reason: '',
    urgencyImpact: '',
    coverageImpact: '',
  };
  
  // Urgency adjustments
  if (coverage.urgency === 'critical') {
    // Critical urgency: be more aggressive
    if (action === 'hold') {
      action = 'raise';
      magnitude = { min: 2, max: 5 };
    } else if (action === 'lower') {
      action = 'hold';
      magnitude = { min: -2, max: 2 };
    } else if (action === 'raise') {
      magnitude = { min: magnitude.min + 3, max: magnitude.max + 5 };
    }
    adjustment.urgencyImpact = 'Critical urgency: Increased aggressiveness';
    confidence = Math.max(40, confidence - 10); // Lower confidence due to desperation
  } else if (coverage.urgency === 'tight') {
    // Tight: moderate adjustment
    if (action === 'lower') {
      magnitude = { min: magnitude.min / 2, max: magnitude.max / 2 };
    }
    adjustment.urgencyImpact = 'Tight urgency: Reduced room to lower';
  } else {
    adjustment.urgencyImpact = 'Comfortable urgency: Normal signals apply';
  }
  
  // Coverage adjustments
  if (coverage.currentCoverage < 50) {
    // Low coverage: need more cattle
    if (action === 'hold' || action === 'lower') {
      action = coverage.urgency === 'critical' ? 'raise' : 'hold';
    }
    adjustment.coverageImpact = `Low coverage (${coverage.currentCoverage}%): Need to secure supply`;
  } else if (coverage.currentCoverage > 80) {
    // High coverage: can be patient
    if (action === 'raise') {
      action = 'hold';
    }
    adjustment.coverageImpact = `Good coverage (${coverage.currentCoverage}%): Can be selective`;
  } else {
    adjustment.coverageImpact = `Moderate coverage (${coverage.currentCoverage}%)`;
  }
  
  adjustment.adjustedAction = action;
  adjustment.adjustedMagnitude = magnitude;
  adjustment.reason = `${adjustment.urgencyImpact}. ${adjustment.coverageImpact}`;
  
  return { action, magnitude, confidence, adjustment };
}

/**
 * Calculate historical average price
 */
function calculateHistoricalAvg(
  prices: PricePoint[],
  region: Region,
  category: Category,
  targetDate: Date
): number {
  const dayMs = 24 * 60 * 60 * 1000;
  const relevant = prices.filter(p => {
    const age = Math.abs(p.date.getTime() - targetDate.getTime());
    return p.region === region && p.category === category && age < dayMs;
  });
  
  if (relevant.length === 0) return 0;
  
  return relevant.reduce((sum, p) => sum + p.effectivePrice, 0) / relevant.length;
}

/**
 * Get action display properties
 */
export function getActionDisplay(action: MoveAction): {
  label: string;
  color: string;
  bgColor: string;
  icon: 'up' | 'down' | 'hold';
} {
  switch (action) {
    case 'raise':
      return {
        label: 'Raise',
        color: 'text-red-700',
        bgColor: 'bg-red-50',
        icon: 'up',
      };
    case 'lower':
      return {
        label: 'Lower',
        color: 'text-green-700',
        bgColor: 'bg-green-50',
        icon: 'down',
      };
    case 'hold':
      return {
        label: 'Hold',
        color: 'text-blue-700',
        bgColor: 'bg-blue-50',
        icon: 'hold',
      };
  }
}

/**
 * Format magnitude range for display
 */
export function formatMagnitude(magnitude: { min: number; max: number }): string {
  const min = Math.round(magnitude.min);
  const max = Math.round(magnitude.max);
  
  if (min === max) {
    return `${min > 0 ? '+' : ''}${min}c`;
  }
  
  // Always show in ascending order
  const lower = Math.min(min, max);
  const upper = Math.max(min, max);
  
  return `${lower > 0 ? '+' : ''}${lower} to ${upper > 0 ? '+' : ''}${upper}c`;
}
