// ============================================
// DATA ORCHESTRATOR
// Coordinates all live feeds with automatic mock fallback
// ============================================

import { PricePoint, Region, Category } from '../types';
import { IngestionResult } from './types';
import { getMLAAdapter, MLAAdapter } from './MLAAdapter';
import { getFXAdapter, FXAdapter, FXData } from './FXAdapter';
import { getWeatherAdapter, WeatherAdapter, WeatherData, SupplyPressureSignal } from './WeatherAdapter';
import { generateDemoData } from './MockAdapter';
import { REGIONS, CATEGORIES, CHANNELS } from '../constants';

/**
 * Data source status
 */
export interface DataSourceStatus {
  name: string;
  type: 'live' | 'manual' | 'mock';
  status: 'healthy' | 'degraded' | 'offline';
  lastFetch: Date | null;
  lastSuccess: Date | null;
  rowsIngested: number;
  error: string | null;
  updateFrequency: string;
  isUsingFallback: boolean;
}

/**
 * Overall system health
 */
export interface SystemHealth {
  overallStatus: 'healthy' | 'degraded' | 'offline';
  usingMockData: boolean;
  lastUpdate: Date;
  sources: DataSourceStatus[];
  fx: FXData | null;
  weather: Map<Region, WeatherData>;
  supplySignals: Map<Region, SupplyPressureSignal>;
}

/**
 * Data Orchestrator
 * 
 * PRIORITY ORDER:
 * 1. Live MLA API data (if available)
 * 2. Live public data scraping
 * 3. Manual CSV uploads
 * 4. Mock data (fallback only)
 * 
 * GUARANTEES:
 * - Never returns empty data
 * - Always shows prices
 * - Clearly indicates when using fallback
 */
export class DataOrchestrator {
  private mlaAdapter: MLAAdapter;
  private fxAdapter: FXAdapter;
  private weatherAdapter: WeatherAdapter;
  
  // Cached combined data
  private cachedPrices: PricePoint[] = [];
  private cachedFX: FXData | null = null;
  private cachedWeather: Map<Region, WeatherData> = new Map();
  private cachedSupplySignals: Map<Region, SupplyPressureSignal> = new Map();
  
  // Status tracking
  private lastFullUpdate: Date | null = null;
  private isUsingMockData: boolean = true;
  private sourceStatuses: Map<string, DataSourceStatus> = new Map();
  
  // Ingestion log
  private ingestionLog: IngestionResult[] = [];
  private readonly MAX_LOG_SIZE = 100;
  
  constructor() {
    this.mlaAdapter = getMLAAdapter();
    this.fxAdapter = getFXAdapter();
    this.weatherAdapter = getWeatherAdapter();
    
    // Initialize source statuses
    this.initializeStatuses();
  }
  
  private initializeStatuses() {
    this.sourceStatuses.set('MLA', {
      name: 'MLA Market Data',
      type: 'live',
      status: 'offline',
      lastFetch: null,
      lastSuccess: null,
      rowsIngested: 0,
      error: null,
      updateFrequency: 'Every 4 hours (daily market close)',
      isUsingFallback: true,
    });
    
    this.sourceStatuses.set('FX', {
      name: 'AUD/USD Exchange Rate',
      type: 'live',
      status: 'offline',
      lastFetch: null,
      lastSuccess: null,
      rowsIngested: 0,
      error: null,
      updateFrequency: 'Every hour',
      isUsingFallback: true,
    });
    
    this.sourceStatuses.set('Weather', {
      name: 'Australian Weather/Rainfall',
      type: 'live',
      status: 'offline',
      lastFetch: null,
      lastSuccess: null,
      rowsIngested: 0,
      error: null,
      updateFrequency: 'Every 6 hours',
      isUsingFallback: true,
    });
    
    this.sourceStatuses.set('Manual', {
      name: 'Manual Grid/Saleyard Uploads',
      type: 'manual',
      status: 'healthy',
      lastFetch: null,
      lastSuccess: null,
      rowsIngested: 0,
      error: null,
      updateFrequency: 'On upload',
      isUsingFallback: false,
    });
    
    this.sourceStatuses.set('Mock', {
      name: 'Demo/Fallback Data',
      type: 'mock',
      status: 'healthy',
      lastFetch: new Date(),
      lastSuccess: new Date(),
      rowsIngested: 36,
      error: null,
      updateFrequency: 'Always available',
      isUsingFallback: false,
    });
  }
  
  /**
   * Get system health overview
   */
  getSystemHealth(): SystemHealth {
    const sources = Array.from(this.sourceStatuses.values());
    
    // Determine overall status
    const liveHealthy = sources.filter(s => s.type === 'live' && s.status === 'healthy').length;
    const liveTotal = sources.filter(s => s.type === 'live').length;
    
    let overallStatus: 'healthy' | 'degraded' | 'offline';
    if (liveHealthy === liveTotal && liveTotal > 0) {
      overallStatus = 'healthy';
    } else if (liveHealthy > 0 || this.cachedPrices.length > 0) {
      overallStatus = 'degraded';
    } else {
      overallStatus = 'offline';
    }
    
    return {
      overallStatus,
      usingMockData: this.isUsingMockData,
      lastUpdate: this.lastFullUpdate || new Date(),
      sources,
      fx: this.cachedFX,
      weather: this.cachedWeather,
      supplySignals: this.cachedSupplySignals,
    };
  }
  
  /**
   * Get ingestion log
   */
  getIngestionLog(): IngestionResult[] {
    return [...this.ingestionLog].reverse(); // Most recent first
  }
  
  /**
   * Fetch all prices with live-first strategy
   */
  async fetchAllPrices(): Promise<{
    prices: PricePoint[];
    isLive: boolean;
    sources: string[];
  }> {
    const allPrices: PricePoint[] = [];
    const sources: string[] = [];
    let hasLiveData = false;
    
    // 1. Try MLA live data first
    try {
      const mlaPrices = await this.mlaAdapter.fetchPrices();
      if (mlaPrices.length > 0) {
        allPrices.push(...mlaPrices);
        sources.push('MLA Live');
        hasLiveData = true;
        
        this.updateSourceStatus('MLA', {
          status: 'healthy',
          lastFetch: new Date(),
          lastSuccess: new Date(),
          rowsIngested: mlaPrices.length,
          error: null,
          isUsingFallback: false,
        });
      } else {
        this.updateSourceStatus('MLA', {
          status: 'degraded',
          lastFetch: new Date(),
          error: 'No data returned',
          isUsingFallback: true,
        });
      }
    } catch (error) {
      this.updateSourceStatus('MLA', {
        status: 'offline',
        lastFetch: new Date(),
        error: error instanceof Error ? error.message : 'Unknown error',
        isUsingFallback: true,
      });
    }
    
    // 2. Check what's missing and fill with mock for complete coverage
    const regions = REGIONS;
    const categories: Category[] = ['cattle', 'lamb'];
    const channels = CHANNELS;
    
    // Track what we have
    const hasPriceFor = (r: Region, cat: Category, ch: string) => {
      return allPrices.some(p => p.region === r && p.category === cat && p.channel === ch);
    };
    
    // Fill gaps with mock data
    if (allPrices.length < regions.length * categories.length * channels.length) {
      const { currentPrices: mockPrices } = await generateDemoData();
      
      for (const mock of mockPrices) {
        if (!hasPriceFor(mock.region, mock.category, mock.channel)) {
          // Mark as fallback data
          const adjustedMock: PricePoint = {
            ...mock,
            source: 'MockAdapter (fallback)',
            confidence: mock.confidence * 0.6, // Lower confidence for mock
            metadata: {
              ...mock.metadata,
              isFallback: true,
            },
          };
          allPrices.push(adjustedMock);
        }
      }
      
      if (!hasLiveData) {
        sources.push('Mock (fallback)');
      }
    }
    
    // Cache results
    this.cachedPrices = allPrices;
    this.lastFullUpdate = new Date();
    this.isUsingMockData = !hasLiveData;
    
    return {
      prices: allPrices,
      isLive: hasLiveData,
      sources,
    };
  }
  
  /**
   * Fetch FX data
   */
  async fetchFXData(): Promise<FXData | null> {
    try {
      const fx = await this.fxAdapter.fetchRate();
      
      if (fx) {
        this.cachedFX = fx;
        this.updateSourceStatus('FX', {
          status: 'healthy',
          lastFetch: new Date(),
          lastSuccess: new Date(),
          rowsIngested: 1,
          error: null,
          isUsingFallback: false,
        });
        return fx;
      }
      
      this.updateSourceStatus('FX', {
        status: 'degraded',
        lastFetch: new Date(),
        error: 'No data returned',
        isUsingFallback: true,
      });
      
      // Return fallback
      return this.cachedFX || {
        pair: 'AUD/USD',
        rate: 0.65, // Reasonable assumption
        change24h: 0,
        changePct24h: 0,
        timestamp: new Date(),
        source: 'fallback estimate',
      };
      
    } catch (error) {
      this.updateSourceStatus('FX', {
        status: 'offline',
        lastFetch: new Date(),
        error: error instanceof Error ? error.message : 'Unknown error',
        isUsingFallback: true,
      });
      
      return this.cachedFX;
    }
  }
  
  /**
   * Fetch weather data for all regions
   */
  async fetchWeatherData(): Promise<Map<Region, WeatherData>> {
    try {
      const weather = await this.weatherAdapter.fetchAllRegions();
      
      if (weather.size > 0) {
        this.cachedWeather = weather;
        
        // Generate supply signals
        this.cachedSupplySignals.clear();
        weather.forEach((data, region) => {
          const signal = this.weatherAdapter.generateSupplySignal(data);
          this.cachedSupplySignals.set(region, signal);
        });
        
        this.updateSourceStatus('Weather', {
          status: 'healthy',
          lastFetch: new Date(),
          lastSuccess: new Date(),
          rowsIngested: weather.size,
          error: null,
          isUsingFallback: false,
        });
        
        return weather;
      }
      
      this.updateSourceStatus('Weather', {
        status: 'degraded',
        lastFetch: new Date(),
        error: 'No data returned',
        isUsingFallback: true,
      });
      
      return this.cachedWeather;
      
    } catch (error) {
      this.updateSourceStatus('Weather', {
        status: 'offline',
        lastFetch: new Date(),
        error: error instanceof Error ? error.message : 'Unknown error',
        isUsingFallback: true,
      });
      
      return this.cachedWeather;
    }
  }
  
  /**
   * Run full ingestion cycle (called by cron)
   */
  async runFullIngestion(): Promise<{
    success: boolean;
    results: IngestionResult[];
    usingLiveData: boolean;
  }> {
    const results: IngestionResult[] = [];
    const startTime = Date.now();
    
    console.log('DataOrchestrator: Starting full ingestion cycle');
    
    // 1. Ingest MLA data
    try {
      const mlaResult = await this.mlaAdapter.ingest();
      results.push(mlaResult);
      this.addToLog(mlaResult);
    } catch (error) {
      results.push({
        source: 'MLAAdapter',
        success: false,
        rowsIngested: 0,
        errors: [error instanceof Error ? error.message : 'Unknown error'],
        timestamp: new Date(),
        durationMs: 0,
      });
    }
    
    // 2. Ingest FX data
    try {
      const fxResult = await this.fxAdapter.ingest();
      results.push(fxResult);
      this.addToLog(fxResult);
    } catch (error) {
      results.push({
        source: 'FXAdapter',
        success: false,
        rowsIngested: 0,
        errors: [error instanceof Error ? error.message : 'Unknown error'],
        timestamp: new Date(),
        durationMs: 0,
      });
    }
    
    // 3. Ingest Weather data
    try {
      const weatherResult = await this.weatherAdapter.ingest();
      results.push(weatherResult);
      this.addToLog(weatherResult);
    } catch (error) {
      results.push({
        source: 'WeatherAdapter',
        success: false,
        rowsIngested: 0,
        errors: [error instanceof Error ? error.message : 'Unknown error'],
        timestamp: new Date(),
        durationMs: 0,
      });
    }
    
    // 4. Fetch combined prices
    const { prices, isLive, sources } = await this.fetchAllPrices();
    
    // 5. Fetch FX
    await this.fetchFXData();
    
    // 6. Fetch weather
    await this.fetchWeatherData();
    
    const totalDuration = Date.now() - startTime;
    const successCount = results.filter(r => r.success).length;
    
    console.log(`DataOrchestrator: Ingestion complete in ${totalDuration}ms. ` +
      `${successCount}/${results.length} sources successful. ` +
      `${prices.length} total price points.`);
    
    return {
      success: successCount > 0,
      results,
      usingLiveData: isLive,
    };
  }
  
  /**
   * Get cached prices (for fast API responses)
   */
  getCachedPrices(): PricePoint[] {
    return this.cachedPrices;
  }
  
  /**
   * Check if we have any data
   */
  hasData(): boolean {
    return this.cachedPrices.length > 0;
  }
  
  /**
   * Is using live data or mock fallback?
   */
  isLive(): boolean {
    return !this.isUsingMockData;
  }
  
  /**
   * Get FX data
   */
  getFXData(): FXData | null {
    return this.cachedFX;
  }
  
  /**
   * Get supply signals
   */
  getSupplySignals(): Map<Region, SupplyPressureSignal> {
    return this.cachedSupplySignals;
  }
  
  /**
   * Update source status
   */
  private updateSourceStatus(
    source: string,
    update: Partial<DataSourceStatus>
  ) {
    const current = this.sourceStatuses.get(source);
    if (current) {
      this.sourceStatuses.set(source, { ...current, ...update });
    }
  }
  
  /**
   * Add to ingestion log
   */
  private addToLog(result: IngestionResult) {
    this.ingestionLog.push(result);
    if (this.ingestionLog.length > this.MAX_LOG_SIZE) {
      this.ingestionLog.shift();
    }
  }
}

// Singleton instance
let orchestratorInstance: DataOrchestrator | null = null;

export function getDataOrchestrator(): DataOrchestrator {
  if (!orchestratorInstance) {
    orchestratorInstance = new DataOrchestrator();
  }
  return orchestratorInstance;
}
