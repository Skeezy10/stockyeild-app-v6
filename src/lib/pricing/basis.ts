// ============================================
// BASIS SPREAD CALCULATOR
// ============================================

import { 
  PricePoint, 
  ChannelComparison, 
  ChannelRecommendation, 
  Region, 
  Category 
} from '../types';
import { REGIONS, CATEGORIES } from '../constants';

/**
 * Calculate basis spread between two channels
 * Positive basis = first channel is more expensive
 * Negative basis = first channel is cheaper
 */
export function calculateBasis(
  price1: PricePoint | null,
  price2: PricePoint | null
): number | null {
  if (!price1 || !price2) return null;
  return Math.round((price1.effectivePrice - price2.effectivePrice) * 10) / 10;
}

/**
 * Generate a channel recommendation based on prices
 * From a BUYER perspective: lower effective price = better
 */
export function generateRecommendation(
  grid: PricePoint | null,
  saleyard: PricePoint | null,
  direct: PricePoint | null
): ChannelRecommendation {
  const prices = [
    { channel: 'grid' as const, price: grid },
    { channel: 'saleyard' as const, price: saleyard },
    { channel: 'direct' as const, price: direct },
  ].filter(p => p.price !== null);
  
  if (prices.length === 0) {
    return {
      preferredChannel: 'grid',
      reason: 'No pricing data available',
      savingsVsGrid: 0,
      confidence: 0,
      signal: 'neutral',
    };
  }
  
  // Sort by effective price (lowest first = best for buyer)
  prices.sort((a, b) => a.price!.effectivePrice - b.price!.effectivePrice);
  
  const best = prices[0];
  const gridPrice = grid?.effectivePrice ?? best.price!.effectivePrice;
  const savings = gridPrice - best.price!.effectivePrice;
  
  // Determine signal strength
  let signal: ChannelRecommendation['signal'];
  if (savings >= 15) signal = 'strong_buy';
  else if (savings >= 5) signal = 'buy';
  else if (savings >= -5) signal = 'neutral';
  else if (savings >= -15) signal = 'avoid';
  else signal = 'strong_avoid';
  
  // Generate reason
  let reason: string;
  if (best.channel === 'grid') {
    reason = 'Grid is competitive with market';
  } else if (savings >= 10) {
    reason = `${capitalize(best.channel)} offers ${savings.toFixed(0)}c/kg savings vs grid`;
  } else if (savings >= 5) {
    reason = `${capitalize(best.channel)} marginally cheaper than grid`;
  } else {
    reason = 'Channels at parity - use preferred procurement method';
  }
  
  // Average confidence across available prices
  const avgConfidence = prices.reduce((sum, p) => sum + (p.price?.confidence ?? 0), 0) / prices.length;
  
  return {
    preferredChannel: best.channel,
    reason,
    savingsVsGrid: Math.round(savings * 10) / 10,
    confidence: Math.round(avgConfidence),
    signal,
  };
}

/**
 * Build complete channel comparison for a region and category
 */
export function buildChannelComparison(
  prices: PricePoint[],
  region: Region,
  category: Category,
  date: Date = new Date()
): ChannelComparison {
  // Find the most recent price for each channel
  const filtered = prices.filter(
    p => p.region === region && p.category === category
  );
  
  const getLatestForChannel = (channel: 'grid' | 'saleyard' | 'direct'): PricePoint | null => {
    const channelPrices = filtered.filter(p => p.channel === channel);
    if (channelPrices.length === 0) return null;
    return channelPrices.reduce((latest, current) => 
      current.date > latest.date ? current : latest
    );
  };
  
  const grid = getLatestForChannel('grid');
  const saleyard = getLatestForChannel('saleyard');
  const direct = getLatestForChannel('direct');
  
  return {
    region,
    category,
    date,
    grid,
    saleyard,
    direct,
    basisGridToSaleyard: calculateBasis(grid, saleyard),
    basisGridToDirect: calculateBasis(grid, direct),
    recommendation: generateRecommendation(grid, saleyard, direct),
  };
}

/**
 * Build channel comparisons for all regions and categories
 */
export function buildAllComparisons(prices: PricePoint[]): ChannelComparison[] {
  const comparisons: ChannelComparison[] = [];
  
  for (const region of REGIONS) {
    for (const category of CATEGORIES) {
      comparisons.push(buildChannelComparison(prices, region, category));
    }
  }
  
  return comparisons;
}

/**
 * Find comparisons with significant basis opportunities
 */
export function findOpportunities(
  comparisons: ChannelComparison[],
  minSavings: number = 5
): ChannelComparison[] {
  return comparisons.filter(c => c.recommendation.savingsVsGrid >= minSavings);
}

/**
 * Find the best opportunity across all regions for a category
 */
export function findBestOpportunity(
  comparisons: ChannelComparison[],
  category: Category
): ChannelComparison | null {
  const categoryComparisons = comparisons.filter(c => c.category === category);
  
  if (categoryComparisons.length === 0) return null;
  
  return categoryComparisons.reduce((best, current) => 
    current.recommendation.savingsVsGrid > best.recommendation.savingsVsGrid 
      ? current 
      : best
  );
}

// Helper
function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
