// ============================================
// EFFECTIVE PRICE CALCULATOR
// With Full Provenance & Breakdown (FIX 1 & FIX 4)
// ============================================

import { 
  PricePoint, 
  Region, 
  Category, 
  Channel, 
  DataProvenance, 
  PriceBreakdown,
  DataHealth
} from '../types';
import { getTransportCost, getTransportDetails } from './transport';
import { generateId } from '../utils';

// Sanity check bounds (c/kg dressed weight)
const PRICE_BOUNDS = {
  cattle: { min: 400, max: 1000, avgMonthly: 680 },
  lamb: { min: 500, max: 1200, avgMonthly: 780 },
};

// Stale thresholds (minutes)
const STALE_THRESHOLD_MINUTES = 240; // 4 hours
const VERY_STALE_THRESHOLD_MINUTES = 1440; // 24 hours

/**
 * Calculate data health from age
 */
export function calculateDataHealth(lastUpdated: Date): DataHealth {
  const ageMinutes = (Date.now() - lastUpdated.getTime()) / (1000 * 60);
  
  if (ageMinutes < STALE_THRESHOLD_MINUTES) return 'live';
  if (ageMinutes < VERY_STALE_THRESHOLD_MINUTES) return 'stale';
  return 'fallback';
}

/**
 * Calculate confidence degradation based on staleness
 */
export function degradeConfidence(baseConfidence: number, health: DataHealth): number {
  switch (health) {
    case 'live':
      return baseConfidence;
    case 'stale':
      return Math.max(30, baseConfidence * 0.7);
    case 'fallback':
      return Math.max(20, baseConfidence * 0.4);
  }
}

/**
 * Create data provenance record
 */
export function createProvenance(
  source: string,
  sourceType: 'live' | 'manual' | 'fallback',
  lastUpdated: Date,
  baseConfidence: number
): DataProvenance {
  const ageMinutes = Math.round((Date.now() - lastUpdated.getTime()) / (1000 * 60));
  const health = calculateDataHealth(lastUpdated);
  const isStale = health === 'stale' || health === 'fallback';
  const isFallback = health === 'fallback' || sourceType === 'fallback';
  const confidence = degradeConfidence(baseConfidence, health);
  
  return {
    source,
    sourceType,
    lastUpdated,
    ageMinutes,
    health,
    confidence,
    isStale,
    isFallback,
  };
}

/**
 * Perform sanity check on price
 */
export function sanityCheckPrice(
  effectivePrice: number,
  category: Category
): { isNormal: boolean; warning?: string } {
  const bounds = PRICE_BOUNDS[category];
  
  if (effectivePrice < bounds.min) {
    return {
      isNormal: false,
      warning: `Price ${effectivePrice}c is ${Math.round(((bounds.min - effectivePrice) / bounds.min) * 100)}% below expected minimum (${bounds.min}c)`,
    };
  }
  
  if (effectivePrice > bounds.max) {
    return {
      isNormal: false,
      warning: `Price ${effectivePrice}c is ${Math.round(((effectivePrice - bounds.max) / bounds.max) * 100)}% above expected maximum (${bounds.max}c)`,
    };
  }
  
  // Check if significantly different from average
  const deviation = Math.abs(effectivePrice - bounds.avgMonthly) / bounds.avgMonthly;
  if (deviation > 0.15) {
    const direction = effectivePrice > bounds.avgMonthly ? 'above' : 'below';
    return {
      isNormal: true,
      warning: `Price is ${Math.round(deviation * 100)}% ${direction} recent average (${bounds.avgMonthly}c)`,
    };
  }
  
  return { isNormal: true };
}

/**
 * Calculate effective price with full breakdown
 */
export function calculateEffectivePrice(
  basePrice: number,
  region: Region,
  channel: Channel,
  category: Category
): { effectivePrice: number; transportCost: number; breakdown: PriceBreakdown } {
  const transportDetails = getTransportDetails(region);
  let transportCost = transportDetails.effectiveCostPerKg;
  
  // Grid pricing often includes some transport allowance
  let adjustedTransport = transportCost;
  if (channel === 'grid') {
    adjustedTransport = transportCost * 0.7;
  }
  
  const effectivePrice = basePrice + adjustedTransport;
  const sanityCheck = sanityCheckPrice(effectivePrice, category);
  
  const breakdown: PriceBreakdown = {
    basePrice,
    freightAdjustment: Math.round(adjustedTransport * 10) / 10,
    conversionFactor: 1, // Already in c/kg dressed
    effectivePrice: Math.round(effectivePrice * 10) / 10,
    assumptions: {
      freightRate: transportDetails.baseRatePerKm,
      distance: transportDetails.distanceKm,
      dressingPct: 52, // Default assumption
      weightBand: '280-340kg', // Default assumption
    },
    sanityCheck,
  };
  
  return {
    effectivePrice: breakdown.effectivePrice,
    transportCost: breakdown.freightAdjustment,
    breakdown,
  };
}

/**
 * Create a complete PricePoint with full provenance
 */
export function createPricePoint(
  basePrice: number,
  region: Region,
  category: Category,
  channel: Channel,
  source: string,
  confidence: number = 70,
  date: Date = new Date(),
  metadata?: Record<string, unknown>
): PricePoint {
  const { effectivePrice, transportCost, breakdown } = calculateEffectivePrice(
    basePrice, region, channel, category
  );
  
  // Determine source type from source name
  const sourceType: 'live' | 'manual' | 'fallback' = 
    source.toLowerCase().includes('mock') || source.toLowerCase().includes('fallback') 
      ? 'fallback'
      : source.toLowerCase().includes('manual') || source.toLowerCase().includes('upload')
      ? 'manual'
      : 'live';
  
  const provenance = createProvenance(source, sourceType, date, confidence);
  
  return {
    id: generateId(),
    date,
    region,
    category,
    channel,
    basePrice,
    effectivePrice,
    transportCost,
    confidence: provenance.confidence, // Use degraded confidence
    source,
    provenance,
    breakdown,
    metadata,
  };
}

/**
 * Compare two prices and determine which is better for a buyer
 */
export function comparePrices(price1: PricePoint, price2: PricePoint): number {
  return price1.effectivePrice - price2.effectivePrice;
}

/**
 * Find the best (lowest) priced channel for a given category and region
 */
export function findBestChannel(
  prices: PricePoint[],
  category: Category,
  region: Region
): PricePoint | null {
  const filtered = prices.filter(
    p => p.category === category && p.region === region
  );
  
  if (filtered.length === 0) return null;
  
  return filtered.reduce((best, current) => 
    current.effectivePrice < best.effectivePrice ? current : best
  );
}

/**
 * Calculate price change percentage
 */
export function calculatePriceChange(current: number, previous: number): number {
  if (previous === 0) return 0;
  return ((current - previous) / previous) * 100;
}

/**
 * Normalize prices to c/kg dressed weight
 */
export function normalizePrice(
  price: number,
  unit: 'ckg_dw' | 'ckg_lw' | 'head' | 'dkg',
  avgDressingPct: number = 52,
  avgKgPerHead: number = 320
): number {
  switch (unit) {
    case 'ckg_dw':
      return price;
    case 'ckg_lw':
      return price / (avgDressingPct / 100);
    case 'head':
      const dressedKgPerHead = avgKgPerHead * (avgDressingPct / 100);
      return (price * 100) / dressedKgPerHead;
    case 'dkg':
      return price * 100;
    default:
      return price;
  }
}
