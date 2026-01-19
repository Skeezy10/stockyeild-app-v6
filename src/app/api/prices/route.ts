import { NextRequest, NextResponse } from 'next/server';
import { getDataOrchestrator } from '@/lib/adapters/DataOrchestrator';
import { generateDemoData } from '@/lib/adapters/MockAdapter';
import { buildAllComparisons } from '@/lib/pricing/basis';
import { detectRegime } from '@/lib/analysis/regime';
import { generateAlerts } from '@/lib/analysis/alerts';
import { generateTodayBrief } from '@/lib/analysis/brief';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

/**
 * PRICES API ENDPOINT
 * 
 * Returns current and historical prices with:
 * - Channel comparisons
 * - Regime detection
 * - Alerts
 * - Today brief
 * - FX data
 * - Weather/supply signals
 * 
 * PRIORITY:
 * 1. Live data from DataOrchestrator
 * 2. Cached data if live unavailable
 * 3. Mock data as final fallback
 */

// In-memory cache
let cachedData: {
  currentPrices: any[];
  historicalPrices: any[];
  comparisons: any[];
  regime: any;
  alerts: any[];
  brief: any;
  fx: any;
  supplySignals: any;
  timestamp: number;
  isLive: boolean;
  sources: string[];
} | null = null;

const CACHE_TTL = 60 * 1000; // 1 minute cache (for fast subsequent requests)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const forceRefresh = searchParams.get('refresh') === 'true';
    
    // Check cache (short TTL for snappy responses)
    if (!forceRefresh && cachedData && Date.now() - cachedData.timestamp < CACHE_TTL) {
      return NextResponse.json({
        ...cachedData,
        cached: true,
        cacheAge: Math.round((Date.now() - cachedData.timestamp) / 1000),
      });
    }
    
    // Get data from orchestrator (live-first with mock fallback)
    const orchestrator = getDataOrchestrator();
    const { prices: currentPrices, isLive, sources } = await orchestrator.fetchAllPrices();
    
    // Fetch FX data
    const fx = await orchestrator.fetchFXData();
    
    // Fetch weather/supply signals
    await orchestrator.fetchWeatherData();
    const supplySignals = orchestrator.getSupplySignals();
    
    // Generate historical (for now, use mock historical - live historical requires MLA API subscription)
    const { historicalPrices } = await generateDemoData();
    
    // Build analysis
    const comparisons = buildAllComparisons(currentPrices);
    const regime = detectRegime(currentPrices, historicalPrices, {
      fx: fx ? { rate: fx.rate, changePct: fx.changePct24h } : undefined,
      supplySignals: supplySignals.size > 0 ? Object.fromEntries(supplySignals) : undefined,
    });
    const alerts = generateAlerts(comparisons, currentPrices, historicalPrices, regime);
    const brief = generateTodayBrief(comparisons, currentPrices, historicalPrices, regime, alerts);
    
    // Cache
    cachedData = {
      currentPrices,
      historicalPrices,
      comparisons,
      regime,
      alerts,
      brief,
      fx,
      supplySignals: Object.fromEntries(supplySignals),
      timestamp: Date.now(),
      isLive,
      sources,
    };
    
    return NextResponse.json({
      currentPrices,
      historicalPrices,
      comparisons,
      regime,
      alerts,
      brief,
      fx,
      supplySignals: Object.fromEntries(supplySignals),
      dataStatus: {
        isLive,
        sources,
        lastUpdate: new Date().toISOString(),
        usingFallback: !isLive,
      },
      cached: false,
      generatedAt: new Date().toISOString(),
    });
    
  } catch (error) {
    console.error('Error fetching prices:', error);
    
    // Try to return cached data even on error
    if (cachedData) {
      return NextResponse.json({
        ...cachedData,
        cached: true,
        cacheAge: Math.round((Date.now() - cachedData.timestamp) / 1000),
        error: 'Refresh failed, returning cached data',
      });
    }
    
    // Final fallback: generate mock data
    try {
      const { currentPrices, historicalPrices } = await generateDemoData();
      const comparisons = buildAllComparisons(currentPrices);
      const regime = detectRegime(currentPrices, historicalPrices);
      const alerts = generateAlerts(comparisons, currentPrices, historicalPrices, regime);
      const brief = generateTodayBrief(comparisons, currentPrices, historicalPrices, regime, alerts);
      
      return NextResponse.json({
        currentPrices,
        historicalPrices,
        comparisons,
        regime,
        alerts,
        brief,
        fx: null,
        supplySignals: {},
        dataStatus: {
          isLive: false,
          sources: ['Mock (emergency fallback)'],
          lastUpdate: new Date().toISOString(),
          usingFallback: true,
        },
        cached: false,
        generatedAt: new Date().toISOString(),
        warning: 'Using emergency fallback data',
      });
      
    } catch (fallbackError) {
      return NextResponse.json(
        { error: 'Failed to fetch prices and fallback also failed' },
        { status: 500 }
      );
    }
  }
}

export async function POST(request: NextRequest) {
  // Force refresh endpoint - clear cache and regenerate
  try {
    cachedData = null;
    
    // Trigger full ingestion
    const orchestrator = getDataOrchestrator();
    await orchestrator.runFullIngestion();
    
    // Then fetch fresh data
    return GET(request);
    
  } catch (error) {
    console.error('Error refreshing prices:', error);
    return NextResponse.json(
      { error: 'Failed to refresh prices' },
      { status: 500 }
    );
  }
}
