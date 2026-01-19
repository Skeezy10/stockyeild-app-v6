// ============================================
// AI PROCUREMENT INTELLIGENCE AGENT
// 
// Learns from historical procurement data and surfaces
// institutional intelligence as observations, NOT recommendations.
// 
// This agent:
// - READS from procurement history only
// - NEVER modifies raw data
// - NEVER says "buy", "sell", or "should"
// - NEVER predicts prices
// - Presents OBSERVATIONS about historical patterns
// ============================================

import {
  ProcurementTransaction,
  ProcurementInsight,
  InsightType,
  InsightCategory,
  BehaviourClassification,
  SupplierPerformance,
  ChannelEffectiveness,
  TimingPattern,
  ProcurementChannel,
} from './procurement-history';
import {
  getAllTransactions,
  queryTransactions,
  getTransactionCount,
  getDateRange,
  assessDataQuality,
} from './procurement-store';
import { generateId } from './utils';

// ============================================
// CONFIGURATION
// ============================================

// Minimum sample sizes for confident insights
const MIN_TRANSACTIONS_FOR_INSIGHT = 10;
const MIN_TRANSACTIONS_FOR_SUPPLIER = 5;
const MIN_TRANSACTIONS_FOR_CHANNEL = 15;
const MIN_TRANSACTIONS_FOR_REGIME = 8;

// Variance thresholds
const HIGH_VARIANCE_THRESHOLD = 0.15; // 15% coefficient of variation
const SIGNIFICANT_DEVIATION = 0.05;   // 5% deviation from average

// ============================================
// MAIN ANALYSIS FUNCTIONS
// ============================================

/**
 * Run full analysis and generate all insights
 */
export function runFullAnalysis(): {
  insights: ProcurementInsight[];
  supplierPerformance: SupplierPerformance[];
  channelEffectiveness: ChannelEffectiveness[];
  dataQuality: ReturnType<typeof assessDataQuality>;
} {
  const dataQuality = assessDataQuality();
  
  if (dataQuality.transactionCount < MIN_TRANSACTIONS_FOR_INSIGHT) {
    return {
      insights: [{
        id: generateId(),
        type: 'context',
        category: 'execution',
        title: 'Insufficient History',
        observation: `Only ${dataQuality.transactionCount} transactions recorded.`,
        historicalContext: 'The agent requires at least 10 transactions to begin identifying patterns.',
        classification: 'insufficient_data',
        confidence: 100,
        sampleSize: dataQuality.transactionCount,
        generatedAt: new Date(),
      }],
      supplierPerformance: [],
      channelEffectiveness: [],
      dataQuality,
    };
  }
  
  const transactions = getAllTransactions();
  
  // Run analyses
  const supplierPerformance = analyseSupplierPerformance(transactions);
  const channelEffectiveness = analyseChannelEffectiveness(transactions);
  const timingPatterns = analyseTimingPatterns(transactions);
  const regimeBehaviours = analyseRegimeBehaviours(transactions);
  
  // Generate insights
  const insights: ProcurementInsight[] = [
    ...generateSupplierInsights(supplierPerformance, transactions),
    ...generateChannelInsights(channelEffectiveness, transactions),
    ...generateTimingInsights(timingPatterns),
    ...generateRegimeInsights(regimeBehaviours, transactions),
    ...generateVarianceInsights(transactions),
    ...generateSubstitutionInsights(transactions),
  ];
  
  // Sort by confidence and relevance
  insights.sort((a, b) => {
    // Warnings first
    if (a.type === 'warning' && b.type !== 'warning') return -1;
    if (b.type === 'warning' && a.type !== 'warning') return 1;
    // Then by confidence
    return b.confidence - a.confidence;
  });
  
  return {
    insights,
    supplierPerformance,
    channelEffectiveness,
    dataQuality,
  };
}

/**
 * Get insights relevant to current context
 */
export function getContextualInsights(context: {
  channel?: ProcurementChannel;
  supplier?: string;
  region?: string;
  regime?: string;
  category?: string;
}): ProcurementInsight[] {
  const { insights } = runFullAnalysis();
  
  return insights.filter(insight => {
    // Include general insights
    if (!insight.relevantTo) return true;
    
    // Match context
    if (context.channel && insight.relevantTo.channel === context.channel) return true;
    if (context.supplier && insight.relevantTo.supplier === context.supplier) return true;
    if (context.region && insight.relevantTo.region === context.region) return true;
    if (context.regime && insight.relevantTo.regime === context.regime) return true;
    
    return false;
  }).slice(0, 10); // Limit to top 10 most relevant
}

// ============================================
// SUPPLIER ANALYSIS
// ============================================

function analyseSupplierPerformance(
  transactions: readonly ProcurementTransaction[]
): SupplierPerformance[] {
  const supplierGroups = new Map<string, ProcurementTransaction[]>();
  
  // Group by supplier
  transactions.forEach(t => {
    const key = t.supplierId || t.supplierName || 'unknown';
    if (!supplierGroups.has(key)) {
      supplierGroups.set(key, []);
    }
    supplierGroups.get(key)!.push(t);
  });
  
  const results: SupplierPerformance[] = [];
  
  supplierGroups.forEach((txns, supplierId) => {
    if (txns.length < MIN_TRANSACTIONS_FOR_SUPPLIER) return;
    
    // Calculate market average for comparison
    const allPrices = transactions.map(t => t.unitPrice);
    const marketAvg = allPrices.reduce((a, b) => a + b, 0) / allPrices.length;
    
    // Supplier prices
    const prices = txns.map(t => t.unitPrice);
    const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
    const priceStdDev = calculateStdDev(prices);
    
    // Quality and delivery
    const qualityScores = txns.filter(t => t.qualityScore).map(t => t.qualityScore!);
    const avgQuality = qualityScores.length > 0
      ? qualityScores.reduce((a, b) => a + b, 0) / qualityScores.length
      : undefined;
    
    const deliveryVariances = txns.filter(t => t.deliveryVariance !== undefined);
    const onTimeCount = deliveryVariances.filter(t => 
      Math.abs(t.deliveryVariance!) <= 1
    ).length;
    const deliveryReliability = deliveryVariances.length > 0
      ? (onTimeCount / deliveryVariances.length) * 100
      : undefined;
    
    // Regime performance
    const regimePerf = new Map<string, number[]>();
    txns.forEach(t => {
      if (t.marketRegime && t.marketIndicator) {
        if (!regimePerf.has(t.marketRegime)) {
          regimePerf.set(t.marketRegime, []);
        }
        const vsMarket = ((t.unitPrice - t.marketIndicator) / t.marketIndicator) * 100;
        regimePerf.get(t.marketRegime)!.push(vsMarket);
      }
    });
    
    const regimePerformance: SupplierPerformance['regimePerformance'] = [];
    regimePerf.forEach((deviations, regime) => {
      if (deviations.length >= 3) {
        regimePerformance.push({
          regime,
          avgPriceVsMarket: deviations.reduce((a, b) => a + b, 0) / deviations.length,
          transactionCount: deviations.length,
        });
      }
    });
    
    // Date range
    const dates = txns.map(t => t.transactionDate.getTime()).sort();
    const firstTransaction = new Date(dates[0]);
    const lastTransaction = new Date(dates[dates.length - 1]);
    const relationshipMonths = Math.round(
      (lastTransaction.getTime() - firstTransaction.getTime()) / (30 * 24 * 60 * 60 * 1000)
    );
    
    results.push({
      supplierId,
      supplierName: txns[0].supplierName || supplierId,
      supplierType: txns[0].supplierType || 'other',
      
      transactionCount: txns.length,
      totalVolume: txns.reduce((sum, t) => sum + t.volume, 0),
      totalValue: txns.reduce((sum, t) => sum + (t.totalValue || 0), 0),
      
      avgPrice,
      priceStdDev,
      priceVsMarket: ((avgPrice - marketAvg) / marketAvg) * 100,
      
      avgQualityScore: avgQuality,
      deliveryReliability,
      volumeConsistency: undefined, // Would need more data
      
      regimePerformance,
      
      lastTransaction,
      relationshipLength: relationshipMonths,
    });
  });
  
  return results;
}

function generateSupplierInsights(
  performance: SupplierPerformance[],
  transactions: readonly ProcurementTransaction[]
): ProcurementInsight[] {
  const insights: ProcurementInsight[] = [];
  
  performance.forEach(supplier => {
    // High variance supplier
    const cv = supplier.priceStdDev / supplier.avgPrice;
    if (cv > HIGH_VARIANCE_THRESHOLD) {
      insights.push({
        id: generateId(),
        type: 'variance',
        category: 'supplier',
        title: 'High Price Variance Observed',
        observation: `Pricing from ${supplier.supplierName} has shown ${(cv * 100).toFixed(1)}% variation across ${supplier.transactionCount} transactions.`,
        historicalContext: 'This level of variation is higher than typical and has historically resulted in less predictable procurement costs.',
        classification: 'high_variance',
        confidence: Math.min(90, 50 + supplier.transactionCount),
        sampleSize: supplier.transactionCount,
        relevantTo: { supplier: supplier.supplierId },
        generatedAt: new Date(),
        dataRange: {
          from: new Date(Math.min(...transactions.filter(t => 
            t.supplierId === supplier.supplierId
          ).map(t => t.transactionDate.getTime()))),
          to: new Date(Math.max(...transactions.filter(t => 
            t.supplierId === supplier.supplierId
          ).map(t => t.transactionDate.getTime()))),
        },
      });
    }
    
    // Above market pricing
    if (supplier.priceVsMarket > SIGNIFICANT_DEVIATION * 100) {
      insights.push({
        id: generateId(),
        type: 'pattern',
        category: 'cost',
        title: 'Above-Market Pricing Pattern',
        observation: `Transactions with ${supplier.supplierName} have historically been ${supplier.priceVsMarket.toFixed(1)}% above the market indicator average.`,
        historicalContext: `Based on ${supplier.transactionCount} transactions over ${supplier.relationshipLength} months.`,
        classification: supplier.priceVsMarket > 10 ? 'historically_inefficient' : 'neutral',
        confidence: Math.min(85, 50 + supplier.transactionCount * 2),
        sampleSize: supplier.transactionCount,
        relevantTo: { supplier: supplier.supplierId },
        generatedAt: new Date(),
      });
    }
    
    // Below market pricing
    if (supplier.priceVsMarket < -SIGNIFICANT_DEVIATION * 100) {
      insights.push({
        id: generateId(),
        type: 'pattern',
        category: 'cost',
        title: 'Below-Market Pricing Pattern',
        observation: `Transactions with ${supplier.supplierName} have historically been ${Math.abs(supplier.priceVsMarket).toFixed(1)}% below the market indicator average.`,
        historicalContext: `Based on ${supplier.transactionCount} transactions over ${supplier.relationshipLength} months.`,
        classification: 'historically_effective',
        confidence: Math.min(85, 50 + supplier.transactionCount * 2),
        sampleSize: supplier.transactionCount,
        relevantTo: { supplier: supplier.supplierId },
        generatedAt: new Date(),
      });
    }
    
    // Regime-specific performance
    supplier.regimePerformance.forEach(regime => {
      if (regime.transactionCount >= MIN_TRANSACTIONS_FOR_REGIME) {
        if (regime.avgPriceVsMarket < -5) {
          insights.push({
            id: generateId(),
            type: 'regime_behaviour',
            category: 'supplier',
            title: 'Favourable Regime Performance',
            observation: `Under ${regime.regime.replace('_', ' ')} conditions, ${supplier.supplierName} has historically provided pricing ${Math.abs(regime.avgPriceVsMarket).toFixed(1)}% below market average.`,
            historicalContext: `This pattern was observed across ${regime.transactionCount} transactions during similar market conditions.`,
            classification: 'conditionally_effective',
            confidence: Math.min(80, 50 + regime.transactionCount * 3),
            sampleSize: regime.transactionCount,
            relevantTo: { 
              supplier: supplier.supplierId,
              regime: regime.regime,
            },
            generatedAt: new Date(),
          });
        }
      }
    });
    
    // Delivery reliability issues
    if (supplier.deliveryReliability !== undefined && supplier.deliveryReliability < 70) {
      insights.push({
        id: generateId(),
        type: 'warning',
        category: 'execution',
        title: 'Delivery Reliability Pattern',
        observation: `Historical delivery performance from ${supplier.supplierName} shows ${supplier.deliveryReliability.toFixed(0)}% on-time delivery rate.`,
        historicalContext: 'Lower reliability has historically been associated with increased operational complexity.',
        classification: 'high_variance',
        confidence: Math.min(85, 50 + supplier.transactionCount),
        sampleSize: supplier.transactionCount,
        relevantTo: { supplier: supplier.supplierId },
        generatedAt: new Date(),
      });
    }
  });
  
  return insights;
}

// ============================================
// CHANNEL ANALYSIS
// ============================================

function analyseChannelEffectiveness(
  transactions: readonly ProcurementTransaction[]
): ChannelEffectiveness[] {
  const channelGroups = new Map<string, ProcurementTransaction[]>();
  
  transactions.forEach(t => {
    if (!channelGroups.has(t.channel)) {
      channelGroups.set(t.channel, []);
    }
    channelGroups.get(t.channel)!.push(t);
  });
  
  const results: ChannelEffectiveness[] = [];
  const totalVolume = transactions.reduce((sum, t) => sum + t.volume, 0);
  
  // Market average
  const allPrices = transactions.filter(t => t.marketIndicator).map(t => ({
    price: t.unitPrice,
    indicator: t.marketIndicator!,
  }));
  
  channelGroups.forEach((txns, channel) => {
    if (txns.length < MIN_TRANSACTIONS_FOR_CHANNEL) return;
    
    // Price vs market
    const pricesWithIndicator = txns.filter(t => t.marketIndicator);
    let avgPriceVsMarket = 0;
    let priceVariability = 0;
    
    if (pricesWithIndicator.length >= 5) {
      const deviations = pricesWithIndicator.map(t => 
        ((t.unitPrice - t.marketIndicator!) / t.marketIndicator!) * 100
      );
      avgPriceVsMarket = deviations.reduce((a, b) => a + b, 0) / deviations.length;
      priceVariability = calculateStdDev(deviations) / Math.abs(avgPriceVsMarket || 1);
    }
    
    // Quality
    const qualityScores = txns.filter(t => t.qualityScore).map(t => t.qualityScore!);
    const qualityConsistency = qualityScores.length > 3
      ? calculateStdDev(qualityScores)
      : 0;
    
    // Regime effectiveness
    const regimePerf = new Map<string, number[]>();
    txns.forEach(t => {
      if (t.marketRegime && t.marketIndicator) {
        if (!regimePerf.has(t.marketRegime)) {
          regimePerf.set(t.marketRegime, []);
        }
        const vsMarket = ((t.unitPrice - t.marketIndicator) / t.marketIndicator) * 100;
        regimePerf.get(t.marketRegime)!.push(vsMarket);
      }
    });
    
    const effectiveInRegimes: string[] = [];
    const ineffectiveInRegimes: string[] = [];
    
    regimePerf.forEach((deviations, regime) => {
      if (deviations.length >= MIN_TRANSACTIONS_FOR_REGIME) {
        const avgDev = deviations.reduce((a, b) => a + b, 0) / deviations.length;
        if (avgDev < -3) {
          effectiveInRegimes.push(regime);
        } else if (avgDev > 5) {
          ineffectiveInRegimes.push(regime);
        }
      }
    });
    
    // Volume share
    const channelVolume = txns.reduce((sum, t) => sum + t.volume, 0);
    
    results.push({
      channel: channel as ProcurementChannel,
      transactionCount: txns.length,
      totalVolume: channelVolume,
      avgPriceVsMarket,
      priceVariability,
      volumeReliability: 0, // Would need more data
      qualityConsistency,
      effectiveInRegimes,
      ineffectiveInRegimes,
      volumeShare: (channelVolume / totalVolume) * 100,
    });
  });
  
  return results;
}

function generateChannelInsights(
  effectiveness: ChannelEffectiveness[],
  transactions: readonly ProcurementTransaction[]
): ProcurementInsight[] {
  const insights: ProcurementInsight[] = [];
  
  effectiveness.forEach(channel => {
    // Consistently effective channel
    if (channel.avgPriceVsMarket < -3 && channel.priceVariability < 0.5) {
      insights.push({
        id: generateId(),
        type: 'pattern',
        category: 'channel',
        title: 'Historically Effective Channel',
        observation: `The ${channel.channel} channel has historically delivered pricing ${Math.abs(channel.avgPriceVsMarket).toFixed(1)}% below market indicators with consistent results.`,
        historicalContext: `Based on ${channel.transactionCount} transactions representing ${channel.volumeShare?.toFixed(0)}% of total volume.`,
        classification: 'historically_effective',
        confidence: Math.min(90, 50 + channel.transactionCount),
        sampleSize: channel.transactionCount,
        relevantTo: { channel: channel.channel },
        generatedAt: new Date(),
      });
    }
    
    // High variance channel
    if (channel.priceVariability > HIGH_VARIANCE_THRESHOLD) {
      insights.push({
        id: generateId(),
        type: 'variance',
        category: 'channel',
        title: 'High Variance Channel',
        observation: `The ${channel.channel} channel has shown significant price variability across transactions.`,
        historicalContext: 'Higher variability channels have historically resulted in less predictable costs.',
        classification: 'high_variance',
        confidence: Math.min(85, 50 + channel.transactionCount),
        sampleSize: channel.transactionCount,
        relevantTo: { channel: channel.channel },
        generatedAt: new Date(),
      });
    }
    
    // Regime-conditional effectiveness
    if (channel.effectiveInRegimes.length > 0) {
      insights.push({
        id: generateId(),
        type: 'regime_behaviour',
        category: 'channel',
        title: 'Conditionally Effective Channel',
        observation: `The ${channel.channel} channel has historically performed well under ${channel.effectiveInRegimes.map(r => r.replace('_', ' ')).join(', ')} conditions.`,
        historicalContext: 'Channel effectiveness has varied with market conditions.',
        classification: 'conditionally_effective',
        confidence: Math.min(80, 50 + channel.transactionCount / 2),
        sampleSize: channel.transactionCount,
        relevantTo: { channel: channel.channel },
        generatedAt: new Date(),
      });
    }
    
    if (channel.ineffectiveInRegimes.length > 0) {
      insights.push({
        id: generateId(),
        type: 'warning',
        category: 'channel',
        title: 'Regime-Sensitive Channel Performance',
        observation: `Historical data suggests the ${channel.channel} channel has underperformed under ${channel.ineffectiveInRegimes.map(r => r.replace('_', ' ')).join(', ')} conditions.`,
        historicalContext: `This pattern was observed when market conditions shifted to these regimes.`,
        classification: 'conditionally_effective',
        confidence: Math.min(75, 45 + channel.transactionCount / 2),
        sampleSize: channel.transactionCount,
        relevantTo: { channel: channel.channel },
        generatedAt: new Date(),
      });
    }
  });
  
  return insights;
}

// ============================================
// TIMING ANALYSIS
// ============================================

function analyseTimingPatterns(
  transactions: readonly ProcurementTransaction[]
): TimingPattern[] {
  const patterns: TimingPattern[] = [];
  
  // Weekly patterns
  const byDayOfWeek = new Map<number, ProcurementTransaction[]>();
  transactions.forEach(t => {
    const day = t.transactionDate.getDay();
    if (!byDayOfWeek.has(day)) {
      byDayOfWeek.set(day, []);
    }
    byDayOfWeek.get(day)!.push(t);
  });
  
  // Find if any day consistently performs better/worse
  const dayAvgDeviations = new Map<number, number>();
  byDayOfWeek.forEach((txns, day) => {
    if (txns.length >= 10) {
      const withIndicator = txns.filter(t => t.marketIndicator);
      if (withIndicator.length >= 5) {
        const avgDev = withIndicator.reduce((sum, t) => 
          sum + ((t.unitPrice - t.marketIndicator!) / t.marketIndicator!) * 100
        , 0) / withIndicator.length;
        dayAvgDeviations.set(day, avgDev);
      }
    }
  });
  
  // Check for significant day patterns
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  dayAvgDeviations.forEach((avgDev, day) => {
    if (Math.abs(avgDev) > 3) {
      patterns.push({
        pattern: `Day-of-week pattern`,
        observation: `Transactions on ${dayNames[day]} have historically been ${avgDev > 0 ? 'above' : 'below'} market average by ${Math.abs(avgDev).toFixed(1)}%.`,
        historicalOutcome: avgDev < -2 ? 'effective' : avgDev > 2 ? 'ineffective' : 'neutral',
        confidence: Math.min(70, 40 + (byDayOfWeek.get(day)?.length || 0) / 2),
        sampleSize: byDayOfWeek.get(day)?.length || 0,
        context: {},
      });
    }
  });
  
  // Monthly patterns
  const byMonth = new Map<number, ProcurementTransaction[]>();
  transactions.forEach(t => {
    const month = t.transactionDate.getMonth();
    if (!byMonth.has(month)) {
      byMonth.set(month, []);
    }
    byMonth.get(month)!.push(t);
  });
  
  return patterns;
}

function generateTimingInsights(patterns: TimingPattern[]): ProcurementInsight[] {
  return patterns
    .filter(p => p.confidence >= 50)
    .map(pattern => ({
      id: generateId(),
      type: 'pattern' as InsightType,
      category: 'timing' as InsightCategory,
      title: pattern.pattern,
      observation: pattern.observation,
      historicalContext: `Based on ${pattern.sampleSize} historical transactions.`,
      classification: pattern.historicalOutcome === 'effective' 
        ? 'historically_effective' as BehaviourClassification
        : pattern.historicalOutcome === 'ineffective'
        ? 'historically_inefficient' as BehaviourClassification
        : 'neutral' as BehaviourClassification,
      confidence: pattern.confidence,
      sampleSize: pattern.sampleSize,
      generatedAt: new Date(),
    }));
}

// ============================================
// REGIME BEHAVIOUR ANALYSIS
// ============================================

function analyseRegimeBehaviours(
  transactions: readonly ProcurementTransaction[]
): Map<string, { 
  transactions: ProcurementTransaction[];
  avgDeviation: number;
  channelBreakdown: Map<string, number>;
}> {
  const regimes = new Map<string, {
    transactions: ProcurementTransaction[];
    avgDeviation: number;
    channelBreakdown: Map<string, number>;
  }>();
  
  transactions.forEach(t => {
    if (!t.marketRegime) return;
    
    if (!regimes.has(t.marketRegime)) {
      regimes.set(t.marketRegime, {
        transactions: [],
        avgDeviation: 0,
        channelBreakdown: new Map(),
      });
    }
    
    const regime = regimes.get(t.marketRegime)!;
    regime.transactions.push(t);
    
    // Track channel usage
    const channelCount = regime.channelBreakdown.get(t.channel) || 0;
    regime.channelBreakdown.set(t.channel, channelCount + 1);
  });
  
  // Calculate average deviations
  regimes.forEach(regime => {
    const withIndicator = regime.transactions.filter(t => t.marketIndicator);
    if (withIndicator.length >= 5) {
      regime.avgDeviation = withIndicator.reduce((sum, t) => 
        sum + ((t.unitPrice - t.marketIndicator!) / t.marketIndicator!) * 100
      , 0) / withIndicator.length;
    }
  });
  
  return regimes;
}

function generateRegimeInsights(
  regimes: Map<string, {
    transactions: ProcurementTransaction[];
    avgDeviation: number;
    channelBreakdown: Map<string, number>;
  }>,
  allTransactions: readonly ProcurementTransaction[]
): ProcurementInsight[] {
  const insights: ProcurementInsight[] = [];
  
  regimes.forEach((data, regime) => {
    if (data.transactions.length < MIN_TRANSACTIONS_FOR_REGIME) return;
    
    // Overall regime performance
    if (Math.abs(data.avgDeviation) > 3) {
      insights.push({
        id: generateId(),
        type: 'regime_behaviour',
        category: 'regime',
        title: `${regime.replace('_', ' ')} Market Behaviour`,
        observation: `Under ${regime.replace('_', ' ')} conditions, historical procurement has been ${data.avgDeviation.toFixed(1)}% ${data.avgDeviation > 0 ? 'above' : 'below'} market indicators.`,
        historicalContext: `Based on ${data.transactions.length} transactions during similar market conditions.`,
        classification: data.avgDeviation < -3 
          ? 'historically_effective' 
          : data.avgDeviation > 3 
          ? 'historically_inefficient' 
          : 'neutral',
        confidence: Math.min(85, 50 + data.transactions.length),
        sampleSize: data.transactions.length,
        relevantTo: { regime },
        generatedAt: new Date(),
      });
    }
    
    // Channel mix during regime
    const totalInRegime = data.transactions.length;
    const normalChannelMix = new Map<string, number>();
    allTransactions.forEach(t => {
      const count = normalChannelMix.get(t.channel) || 0;
      normalChannelMix.set(t.channel, count + 1);
    });
    
    const totalAll = allTransactions.length;
    
    data.channelBreakdown.forEach((count, channel) => {
      const regimeShare = (count / totalInRegime) * 100;
      const normalShare = ((normalChannelMix.get(channel) || 0) / totalAll) * 100;
      
      if (Math.abs(regimeShare - normalShare) > 15) {
        insights.push({
          id: generateId(),
          type: 'regime_behaviour',
          category: 'channel',
          title: 'Channel Shift During Regime',
          observation: `During ${regime.replace('_', ' ')} conditions, ${channel} channel usage ${regimeShare > normalShare ? 'increased' : 'decreased'} to ${regimeShare.toFixed(0)}% from typical ${normalShare.toFixed(0)}%.`,
          historicalContext: 'This shift in channel preference was observed during similar market conditions.',
          classification: 'conditionally_effective',
          confidence: Math.min(75, 40 + count),
          sampleSize: count,
          relevantTo: { channel: channel as ProcurementChannel, regime },
          generatedAt: new Date(),
        });
      }
    });
  });
  
  return insights;
}

// ============================================
// VARIANCE & SUBSTITUTION ANALYSIS
// ============================================

function generateVarianceInsights(
  transactions: readonly ProcurementTransaction[]
): ProcurementInsight[] {
  const insights: ProcurementInsight[] = [];
  
  // Volume variance analysis
  const withVolumeVariance = transactions.filter(t => t.volumeVariance !== undefined);
  if (withVolumeVariance.length >= 20) {
    const avgVariance = withVolumeVariance.reduce((sum, t) => 
      sum + Math.abs(t.volumeVariance!)
    , 0) / withVolumeVariance.length;
    
    if (avgVariance > 10) {
      insights.push({
        id: generateId(),
        type: 'warning',
        category: 'execution',
        title: 'Volume Variance Pattern',
        observation: `Historical transactions show an average volume variance of ${avgVariance.toFixed(1)}% from ordered quantities.`,
        historicalContext: 'This level of variance affects planning and may indicate supply reliability challenges.',
        classification: 'high_variance',
        confidence: Math.min(80, 50 + withVolumeVariance.length / 2),
        sampleSize: withVolumeVariance.length,
        generatedAt: new Date(),
      });
    }
  }
  
  return insights;
}

function generateSubstitutionInsights(
  transactions: readonly ProcurementTransaction[]
): ProcurementInsight[] {
  const insights: ProcurementInsight[] = [];
  
  // Look for supplier changes over time
  const byMonth = new Map<string, Set<string>>();
  transactions.forEach(t => {
    const month = t.yearMonth || t.transactionDate.toISOString().slice(0, 7);
    const supplier = t.supplierId || t.supplierName || 'unknown';
    
    if (!byMonth.has(month)) {
      byMonth.set(month, new Set());
    }
    byMonth.get(month)!.add(supplier);
  });
  
  // Check for increasing/decreasing supplier diversity
  const months = Array.from(byMonth.keys()).sort();
  if (months.length >= 6) {
    const firstHalf = months.slice(0, Math.floor(months.length / 2));
    const secondHalf = months.slice(Math.floor(months.length / 2));
    
    const firstHalfSuppliers = new Set<string>();
    const secondHalfSuppliers = new Set<string>();
    
    firstHalf.forEach(m => byMonth.get(m)!.forEach(s => firstHalfSuppliers.add(s)));
    secondHalf.forEach(m => byMonth.get(m)!.forEach(s => secondHalfSuppliers.add(s)));
    
    const diversityChange = secondHalfSuppliers.size - firstHalfSuppliers.size;
    
    if (Math.abs(diversityChange) >= 2) {
      insights.push({
        id: generateId(),
        type: 'pattern',
        category: 'supplier',
        title: 'Supplier Diversity Trend',
        observation: `Supplier diversity has ${diversityChange > 0 ? 'increased' : 'decreased'} over time, from ${firstHalfSuppliers.size} to ${secondHalfSuppliers.size} active suppliers.`,
        historicalContext: diversityChange > 0 
          ? 'Increased supplier diversity may provide more procurement flexibility.'
          : 'Decreased supplier diversity may indicate consolidation or supply constraints.',
        classification: 'neutral',
        confidence: 65,
        sampleSize: transactions.length,
        generatedAt: new Date(),
      });
    }
  }
  
  return insights;
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function calculateStdDev(values: number[]): number {
  if (values.length < 2) return 0;
  
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const squareDiffs = values.map(v => Math.pow(v - mean, 2));
  const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / values.length;
  
  return Math.sqrt(avgSquareDiff);
}
