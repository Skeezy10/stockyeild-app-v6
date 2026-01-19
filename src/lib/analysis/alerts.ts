// ============================================
// ALERT GENERATION SYSTEM
// ============================================

import { 
  Alert, 
  AlertType, 
  AlertSeverity, 
  PricePoint, 
  ChannelComparison,
  RegimeState,
  AlertThreshold 
} from '../types';
import { DEFAULT_ALERT_THRESHOLDS, REGIONS, CATEGORIES } from '../constants';
import { generateId, formatPrice, formatCategory, formatRegion } from '../utils';
import { differenceInHours, subDays } from 'date-fns';

// In-memory alert thresholds (load from Supabase in production)
let alertThresholds: AlertThreshold[] = DEFAULT_ALERT_THRESHOLDS.map((t, i) => ({
  ...t,
  id: `threshold-${i}`,
}));

/**
 * Generate alerts based on current market data
 */
export function generateAlerts(
  comparisons: ChannelComparison[],
  currentPrices: PricePoint[],
  historicalPrices: PricePoint[],
  regime: RegimeState,
  previousRegime?: RegimeState
): Alert[] {
  const alerts: Alert[] = [];
  const now = new Date();
  
  // Check for divergence alerts
  alerts.push(...generateDivergenceAlerts(comparisons));
  
  // Check for sudden move alerts
  alerts.push(...generateSuddenMoveAlerts(currentPrices, historicalPrices));
  
  // Check for regime shift alerts
  if (previousRegime && regime.current !== previousRegime.current) {
    alerts.push(generateRegimeShiftAlert(regime, previousRegime));
  }
  
  // Check for stale data alerts
  alerts.push(...generateStaleDataAlerts(currentPrices));
  
  // Check for opportunity alerts
  alerts.push(...generateOpportunityAlerts(comparisons));
  
  return alerts;
}

/**
 * Generate alerts for unusual basis spreads
 */
function generateDivergenceAlerts(comparisons: ChannelComparison[]): Alert[] {
  const alerts: Alert[] = [];
  const threshold = getThreshold('divergence', 'basis_grid_to_saleyard', 'gt');
  const discountThreshold = getThreshold('divergence', 'basis_grid_to_saleyard', 'lt');
  
  for (const comparison of comparisons) {
    const basis = comparison.basisGridToSaleyard;
    
    if (basis === null) continue;
    
    // Grid premium alert (grid is expensive)
    if (threshold && basis > threshold.value) {
      alerts.push({
        id: generateId(),
        type: 'divergence',
        severity: basis > threshold.value * 1.5 ? 'critical' : 'warning',
        title: `High Grid Premium: ${formatRegion(comparison.region)} ${formatCategory(comparison.category)}`,
        description: `Grid is trading ${formatPrice(basis)} above saleyard. Consider alternative channels.`,
        region: comparison.region,
        category: comparison.category,
        value: basis,
        threshold: threshold.value,
        suggestedAction: `Consider buying via ${comparison.recommendation.preferredChannel} instead of grid`,
        createdAt: new Date(),
        acknowledged: false,
      });
    }
    
    // Grid discount alert (unusual - grid is cheap)
    if (discountThreshold && basis < discountThreshold.value) {
      alerts.push({
        id: generateId(),
        type: 'divergence',
        severity: 'info',
        title: `Grid Discount: ${formatRegion(comparison.region)} ${formatCategory(comparison.category)}`,
        description: `Grid is trading ${formatPrice(Math.abs(basis))} below saleyard. Unusual opportunity.`,
        region: comparison.region,
        category: comparison.category,
        value: basis,
        threshold: discountThreshold.value,
        suggestedAction: 'Lock in grid pricing while it remains competitive',
        createdAt: new Date(),
        acknowledged: false,
      });
    }
  }
  
  return alerts;
}

/**
 * Generate alerts for sudden price movements
 */
function generateSuddenMoveAlerts(
  currentPrices: PricePoint[],
  historicalPrices: PricePoint[]
): Alert[] {
  const alerts: Alert[] = [];
  const threshold = getThreshold('sudden_move', 'price_change_pct', 'gt');
  
  if (!threshold) return alerts;
  
  const yesterday = subDays(new Date(), 1);
  
  for (const current of currentPrices) {
    // Find yesterday's price for same region/category/channel
    const previous = historicalPrices.find(p => 
      p.region === current.region &&
      p.category === current.category &&
      p.channel === current.channel &&
      Math.abs(p.date.getTime() - yesterday.getTime()) < 24 * 60 * 60 * 1000
    );
    
    if (!previous) continue;
    
    const changePercent = ((current.effectivePrice - previous.effectivePrice) / previous.effectivePrice) * 100;
    
    if (Math.abs(changePercent) > threshold.value) {
      const direction = changePercent > 0 ? 'up' : 'down';
      const sentiment = changePercent > 0 ? 'Prices rising' : 'Prices falling';
      const buyerImpact = changePercent > 0 ? 'costs increasing' : 'potential savings';
      
      alerts.push({
        id: generateId(),
        type: 'sudden_move',
        severity: Math.abs(changePercent) > threshold.value * 2 ? 'critical' : 'warning',
        title: `Sudden ${direction === 'up' ? 'Rise' : 'Drop'}: ${formatRegion(current.region)} ${formatCategory(current.category)} ${current.channel}`,
        description: `${sentiment} ${Math.abs(changePercent).toFixed(1)}% in 24 hours (${buyerImpact})`,
        region: current.region,
        category: current.category,
        channel: current.channel,
        value: changePercent,
        threshold: threshold.value,
        suggestedAction: direction === 'up' 
          ? 'Consider accelerating purchases before further increases'
          : 'Opportunity to buy at lower prices',
        createdAt: new Date(),
        acknowledged: false,
      });
    }
  }
  
  return alerts;
}

/**
 * Generate alert for regime shift
 */
function generateRegimeShiftAlert(
  current: RegimeState,
  previous: RegimeState
): Alert {
  return {
    id: generateId(),
    type: 'regime_shift',
    severity: current.confidence > 70 ? 'warning' : 'info',
    title: `Market Regime Shift Detected`,
    description: `Market moved from ${formatRegimeType(previous.current)} to ${formatRegimeType(current.current)}`,
    suggestedAction: current.description,
    createdAt: new Date(),
    acknowledged: false,
  };
}

/**
 * Generate alerts for stale data
 */
function generateStaleDataAlerts(prices: PricePoint[]): Alert[] {
  const alerts: Alert[] = [];
  const threshold = getThreshold('data_stale', 'hours_since_update', 'gt');
  
  if (!threshold) return alerts;
  
  const now = new Date();
  
  // Group by region/category and find most recent
  const groups = new Map<string, PricePoint>();
  
  for (const price of prices) {
    const key = `${price.region}-${price.category}`;
    const existing = groups.get(key);
    if (!existing || price.date > existing.date) {
      groups.set(key, price);
    }
  }
  
  groups.forEach((price) => {
    const hoursOld = differenceInHours(now, price.date);
    
    if (hoursOld > threshold.value) {
      alerts.push({
        id: generateId(),
        type: 'data_stale',
        severity: hoursOld > threshold.value * 2 ? 'critical' : 'warning',
        title: `Stale Data: ${formatRegion(price.region)} ${formatCategory(price.category)}`,
        description: `No updates for ${Math.round(hoursOld)} hours. Prices may be outdated.`,
        region: price.region,
        category: price.category,
        value: hoursOld,
        threshold: threshold.value,
        suggestedAction: 'Check data sources or upload fresh prices',
        createdAt: new Date(),
        acknowledged: false,
      });
    }
  });
  
  return alerts;
}

/**
 * Generate alerts for buying opportunities
 */
function generateOpportunityAlerts(comparisons: ChannelComparison[]): Alert[] {
  const alerts: Alert[] = [];
  
  for (const comparison of comparisons) {
    const savings = comparison.recommendation.savingsVsGrid;
    
    // Only alert on significant opportunities
    if (savings >= 10 && comparison.recommendation.signal === 'strong_buy') {
      alerts.push({
        id: generateId(),
        type: 'opportunity',
        severity: 'info',
        title: `Buying Opportunity: ${formatRegion(comparison.region)} ${formatCategory(comparison.category)}`,
        description: `${comparison.recommendation.preferredChannel} offers ${formatPrice(savings)} savings vs grid`,
        region: comparison.region,
        category: comparison.category,
        channel: comparison.recommendation.preferredChannel,
        value: savings,
        suggestedAction: comparison.recommendation.reason,
        createdAt: new Date(),
        acknowledged: false,
      });
    }
  }
  
  return alerts;
}

/**
 * Get alert threshold from settings
 */
function getThreshold(
  alertType: AlertType,
  metric: string,
  operator: string
): AlertThreshold | undefined {
  return alertThresholds.find(
    t => t.alert_type === alertType && 
         t.metric === metric && 
         t.operator === operator &&
         t.enabled
  );
}

/**
 * Update alert thresholds
 */
export function updateAlertThreshold(
  id: string,
  updates: Partial<AlertThreshold>
): AlertThreshold | null {
  const index = alertThresholds.findIndex(t => t.id === id);
  if (index === -1) return null;
  
  alertThresholds[index] = { ...alertThresholds[index], ...updates };
  return alertThresholds[index];
}

/**
 * Get all alert thresholds
 */
export function getAlertThresholds(): AlertThreshold[] {
  return [...alertThresholds];
}

/**
 * Format regime type for display
 */
function formatRegimeType(regime: string): string {
  return regime
    .split('_')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * Filter alerts by criteria
 */
export function filterAlerts(
  alerts: Alert[],
  filters: {
    types?: AlertType[];
    severities?: AlertSeverity[];
    regions?: string[];
    categories?: string[];
    acknowledged?: boolean;
  }
): Alert[] {
  return alerts.filter(alert => {
    if (filters.types && !filters.types.includes(alert.type)) return false;
    if (filters.severities && !filters.severities.includes(alert.severity)) return false;
    if (filters.regions && alert.region && !filters.regions.includes(alert.region)) return false;
    if (filters.categories && alert.category && !filters.categories.includes(alert.category)) return false;
    if (filters.acknowledged !== undefined && alert.acknowledged !== filters.acknowledged) return false;
    return true;
  });
}

/**
 * Sort alerts by severity and recency
 */
export function sortAlerts(alerts: Alert[]): Alert[] {
  const severityOrder: Record<AlertSeverity, number> = {
    critical: 0,
    warning: 1,
    info: 2,
  };
  
  return [...alerts].sort((a, b) => {
    // First by severity
    const severityDiff = severityOrder[a.severity] - severityOrder[b.severity];
    if (severityDiff !== 0) return severityDiff;
    
    // Then by recency
    return b.createdAt.getTime() - a.createdAt.getTime();
  });
}
