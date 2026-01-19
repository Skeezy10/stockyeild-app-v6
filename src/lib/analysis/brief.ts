// ============================================
// TODAY BRIEF GENERATOR
// Creates the executive summary for the dashboard
// ============================================

import { 
  TodayBrief, 
  BriefBullet, 
  PricePoint, 
  ChannelComparison,
  RegimeState,
  Alert
} from '../types';
import { REGIONS, CATEGORIES } from '../constants';
import { formatPrice, formatPercent, formatRegion, formatCategory } from '../utils';
import { getOverallFreshness } from '../pricing/confidence';
import { findBestOpportunity } from '../pricing/basis';
import { subDays } from 'date-fns';

/**
 * Generate the Today Brief summary
 */
export function generateTodayBrief(
  comparisons: ChannelComparison[],
  currentPrices: PricePoint[],
  historicalPrices: PricePoint[],
  regime: RegimeState,
  alerts: Alert[]
): TodayBrief {
  const now = new Date();
  
  // Generate bullets
  const bullets = generateBullets(comparisons, currentPrices, historicalPrices, regime, alerts);
  
  // Find best recommendations by category
  const cattleBest = findBestOpportunity(comparisons, 'cattle');
  const lambBest = findBestOpportunity(comparisons, 'lamb');
  
  // Determine market sentiment from buyer perspective
  // Falling prices = bullish for buyer, rising prices = bearish
  const avgPriceChange = calculateAveragePriceChange(currentPrices, historicalPrices);
  const marketSentiment = avgPriceChange < -1 ? 'bullish' : avgPriceChange > 1 ? 'bearish' : 'neutral';
  
  // Get data freshness
  const dataFreshness = getOverallFreshness(currentPrices);
  
  return {
    date: now,
    bullets,
    regime,
    topRecommendation: {
      cattle: cattleBest ? {
        ...cattleBest.recommendation,
        region: cattleBest.region,
      } : {
        preferredChannel: 'grid',
        reason: 'No data available',
        savingsVsGrid: 0,
        confidence: 0,
        signal: 'neutral',
        region: 'NSW' as const,
      },
      lamb: lambBest ? {
        ...lambBest.recommendation,
        region: lambBest.region,
      } : {
        preferredChannel: 'grid',
        reason: 'No data available',
        savingsVsGrid: 0,
        confidence: 0,
        signal: 'neutral',
        region: 'NSW' as const,
      },
    },
    marketSentiment,
    dataFreshness,
  };
}

/**
 * Generate the 5 key bullets for Today Brief
 */
function generateBullets(
  comparisons: ChannelComparison[],
  currentPrices: PricePoint[],
  historicalPrices: PricePoint[],
  regime: RegimeState,
  alerts: Alert[]
): BriefBullet[] {
  const bullets: BriefBullet[] = [];
  
  // 1. Overall market direction
  const avgChange = calculateAveragePriceChange(currentPrices, historicalPrices);
  if (Math.abs(avgChange) > 0.5) {
    bullets.push({
      icon: avgChange > 0 ? 'arrow_up' : 'arrow_down',
      text: avgChange > 0 
        ? `Market up ${formatPercent(avgChange)} this week — procurement costs rising`
        : `Market down ${formatPercent(Math.abs(avgChange))} this week — buying opportunity`,
      importance: Math.abs(avgChange) > 3 ? 'high' : 'medium',
    });
  } else {
    bullets.push({
      icon: 'info',
      text: 'Market stable this week — prices holding steady',
      importance: 'low',
    });
  }
  
  // 2. Best cattle opportunity
  const cattleOpp = findBestOpportunity(comparisons, 'cattle');
  if (cattleOpp && cattleOpp.recommendation.savingsVsGrid > 0) {
    bullets.push({
      icon: 'check',
      text: `Best cattle: ${cattleOpp.recommendation.preferredChannel} in ${formatRegion(cattleOpp.region)} — ${formatPrice(cattleOpp.recommendation.savingsVsGrid)} under grid`,
      importance: cattleOpp.recommendation.savingsVsGrid > 10 ? 'high' : 'medium',
    });
  } else {
    bullets.push({
      icon: 'info',
      text: 'Cattle: Grid is competitive across all regions',
      importance: 'low',
    });
  }
  
  // 3. Best lamb opportunity
  const lambOpp = findBestOpportunity(comparisons, 'lamb');
  if (lambOpp && lambOpp.recommendation.savingsVsGrid > 0) {
    bullets.push({
      icon: 'check',
      text: `Best lamb: ${lambOpp.recommendation.preferredChannel} in ${formatRegion(lambOpp.region)} — ${formatPrice(lambOpp.recommendation.savingsVsGrid)} under grid`,
      importance: lambOpp.recommendation.savingsVsGrid > 10 ? 'high' : 'medium',
    });
  } else {
    bullets.push({
      icon: 'info',
      text: 'Lamb: Grid is competitive across all regions',
      importance: 'low',
    });
  }
  
  // 4. Regime/macro signal
  if (regime.current !== 'neutral' && regime.confidence > 60) {
    const regimeText = getRegimeBulletText(regime);
    bullets.push({
      icon: 'alert',
      text: regimeText,
      importance: regime.confidence > 80 ? 'high' : 'medium',
    });
  } else {
    bullets.push({
      icon: 'info',
      text: 'No strong macro signals — market trading on fundamentals',
      importance: 'low',
    });
  }
  
  // 5. Key alert or regional note
  const criticalAlerts = alerts.filter(a => a.severity === 'critical');
  if (criticalAlerts.length > 0) {
    bullets.push({
      icon: 'alert',
      text: `⚠️ ${criticalAlerts.length} critical alert${criticalAlerts.length > 1 ? 's' : ''}: ${criticalAlerts[0].title}`,
      importance: 'high',
    });
  } else {
    // Add a regional insight instead
    const waPrice = currentPrices.find(p => p.region === 'WA' && p.category === 'cattle');
    const nswPrice = currentPrices.find(p => p.region === 'NSW' && p.category === 'cattle');
    
    if (waPrice && nswPrice) {
      const waSavings = nswPrice.basePrice - waPrice.basePrice;
      if (waSavings > 20) {
        bullets.push({
          icon: 'info',
          text: `WA cattle ${formatPrice(waSavings)} under east coast base — but note high freight`,
          importance: 'medium',
        });
      } else {
        bullets.push({
          icon: 'check',
          text: 'Regional spreads normal — no arbitrage opportunities',
          importance: 'low',
        });
      }
    } else {
      bullets.push({
        icon: 'info',
        text: 'Limited regional data — check individual channels',
        importance: 'low',
      });
    }
  }
  
  return bullets.slice(0, 5); // Ensure max 5 bullets
}

/**
 * Calculate average price change vs previous period
 */
function calculateAveragePriceChange(
  currentPrices: PricePoint[],
  historicalPrices: PricePoint[]
): number {
  if (currentPrices.length === 0 || historicalPrices.length === 0) return 0;
  
  const weekAgo = subDays(new Date(), 7);
  
  let totalChange = 0;
  let count = 0;
  
  for (const current of currentPrices) {
    // Find corresponding historical price
    const historical = historicalPrices.find(h => 
      h.region === current.region &&
      h.category === current.category &&
      h.channel === current.channel &&
      Math.abs(h.date.getTime() - weekAgo.getTime()) < 2 * 24 * 60 * 60 * 1000
    );
    
    if (historical && historical.effectivePrice > 0) {
      const change = ((current.effectivePrice - historical.effectivePrice) / historical.effectivePrice) * 100;
      totalChange += change;
      count++;
    }
  }
  
  return count > 0 ? totalChange / count : 0;
}

/**
 * Get regime-specific bullet text
 */
function getRegimeBulletText(regime: RegimeState): string {
  switch (regime.current) {
    case 'supply_driven':
      return 'Supply-driven market — good time to secure volume';
    case 'demand_driven':
      return 'Demand-driven market — expect price pressure, lock in supply early';
    case 'fx_driven':
      return 'FX volatility affecting prices — watch AUD/USD closely';
    case 'liquidity_driven':
      return 'Low market liquidity — prices may be unreliable';
    case 'shock_driven':
      return '⚠️ Market shock detected — exercise caution, prices volatile';
    default:
      return 'Market conditions normal';
  }
}

/**
 * Get market sentiment emoji
 */
export function getSentimentEmoji(sentiment: 'bullish' | 'bearish' | 'neutral'): string {
  switch (sentiment) {
    case 'bullish': return '📈';  // Good for buyer = lower costs coming
    case 'bearish': return '📉';  // Bad for buyer = higher costs coming
    default: return '➡️';
  }
}

/**
 * Get freshness indicator
 */
export function getFreshnessIndicator(freshness: 'live' | 'recent' | 'stale'): {
  text: string;
  color: string;
} {
  switch (freshness) {
    case 'live':
      return { text: 'Live', color: 'text-green-600' };
    case 'recent':
      return { text: 'Recent', color: 'text-yellow-600' };
    case 'stale':
      return { text: 'Stale', color: 'text-red-600' };
  }
}
