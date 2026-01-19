import { NextRequest, NextResponse } from 'next/server';
import { getDataOrchestrator } from '@/lib/adapters/DataOrchestrator';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

/**
 * INGESTION API ENDPOINT
 * 
 * Called by Vercel Cron every 4 hours (or manually).
 * Fetches data from ALL live sources:
 * 1. MLA Market Data (cattle/lamb indicators)
 * 2. FX Data (AUD/USD)
 * 3. Weather Data (rainfall/drought)
 * 
 * Falls back to mock data automatically if live feeds fail.
 */
export async function GET(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    // Verify cron secret (security)
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    
    // In production, verify the secret
    // Allow bypass in development or demo mode
    const isProduction = process.env.NODE_ENV === 'production';
    const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
    
    if (cronSecret && authHeader !== `Bearer ${cronSecret}` && isProduction && !isDemoMode) {
      return NextResponse.json(
        { error: 'Unauthorized - invalid CRON_SECRET' },
        { status: 401 }
      );
    }
    
    // Run full ingestion via orchestrator
    const orchestrator = getDataOrchestrator();
    const { success, results, usingLiveData } = await orchestrator.runFullIngestion();
    
    // Get system health
    const health = orchestrator.getSystemHealth();
    
    // Calculate totals
    const totalRecords = results.reduce((sum, r) => sum + r.rowsIngested, 0);
    const successCount = results.filter(r => r.success).length;
    const totalDuration = Date.now() - startTime;
    
    return NextResponse.json({
      success,
      message: usingLiveData 
        ? `Live data: Ingested ${totalRecords} records from ${successCount}/${results.length} sources`
        : `Fallback mode: Using mock data (${totalRecords} records)`,
      timestamp: new Date().toISOString(),
      durationMs: totalDuration,
      usingLiveData,
      systemStatus: health.overallStatus,
      sources: results.map(r => ({
        name: r.source,
        success: r.success,
        rowsIngested: r.rowsIngested,
        errors: r.errors,
        durationMs: r.durationMs,
      })),
      dataHealth: {
        fx: health.fx ? {
          rate: health.fx.rate,
          timestamp: health.fx.timestamp,
          source: health.fx.source,
        } : null,
        weatherRegions: health.weather.size,
        supplySignals: health.supplySignals.size,
      },
    });
    
  } catch (error) {
    console.error('Ingest error:', error);
    
    // Even on error, try to return something useful
    const orchestrator = getDataOrchestrator();
    const hasCachedData = orchestrator.hasData();
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Ingestion failed',
      message: hasCachedData 
        ? 'Error during ingestion, but cached data is available'
        : 'Ingestion failed with no cached data',
      timestamp: new Date().toISOString(),
      hasCachedData,
    }, { status: hasCachedData ? 207 : 500 }); // 207 = Multi-Status (partial success)
  }
}

/**
 * Manual trigger endpoint (POST)
 * Use this to force a refresh outside of cron schedule
 */
export async function POST(request: NextRequest) {
  // Same logic as GET
  return GET(request);
}
