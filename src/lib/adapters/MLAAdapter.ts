// ============================================
// MLA MARKET DATA ADAPTER - LIVE FEED
// Fetches real cattle and lamb indicators from MLA
// ============================================

import { DataAdapter, IngestionResult } from './types';
import { PricePoint, Region, Category } from '../types';
import { createPricePoint } from '../pricing/calculator';
import { REGIONS } from '../constants';

/**
 * MLA (Meat & Livestock Australia) Market Data Adapter
 * 
 * LIVE DATA SOURCES:
 * 1. MLA Statistics Database API (requires subscription key)
 * 2. MLA Public Market Reports (free, daily)
 * 
 * KEY INDICATORS:
 * - EYCI: Eastern Young Cattle Indicator
 * - WYCI: Western Young Cattle Indicator  
 * - ESTLI: Eastern States Trade Lamb Indicator
 * - National Saleyard Throughput
 * - National Slaughter Numbers
 * 
 * API DOCUMENTATION: https://statistics.mla.com.au/
 * 
 * REQUIRED ENV VARIABLES:
 * - MLA_API_KEY: Your MLA Statistics API subscription key
 *   (Get one at: https://www.mla.com.au/statistics-data/)
 */
export class MLAAdapter implements DataAdapter {
  name = 'MLAAdapter';
  description = 'Live MLA market indicators (EYCI, ESTLI, saleyard data)';
  
  // MLA Statistics API endpoint
  private readonly MLA_API_BASE = 'https://statistics.mla.com.au/api/v1';
  
  // Alternative: MLA public market reports page
  private readonly MLA_REPORTS_URL = 'https://www.mla.com.au/prices-markets/market-reports-prices/';
  
  // Track last successful fetch
  private lastFetch: Date | null = null;
  private lastFetchStatus: 'success' | 'failed' | 'pending' = 'pending';
  private lastRowCount: number = 0;
  private lastError: string | null = null;
  
  // Cache for rate limiting
  private cache: Map<string, { data: any; timestamp: Date }> = new Map();
  private readonly CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
  
  /**
   * Check if API key is configured
   */
  private getApiKey(): string | null {
    return process.env.MLA_API_KEY || null;
  }
  
  async isAvailable(): Promise<boolean> {
    const apiKey = this.getApiKey();
    if (apiKey) {
      // Test API connectivity
      try {
        const response = await fetch(`${this.MLA_API_BASE}/indicators/list`, {
          headers: { 'X-Api-Key': apiKey },
          signal: AbortSignal.timeout(5000),
        });
        return response.ok;
      } catch {
        return false;
      }
    }
    // Without API key, we can still try to fetch public data
    return true;
  }
  
  /**
   * Get adapter health status
   */
  getStatus(): {
    lastFetch: Date | null;
    status: string;
    rowsIngested: number;
    error: string | null;
    hasApiKey: boolean;
  } {
    return {
      lastFetch: this.lastFetch,
      status: this.lastFetchStatus,
      rowsIngested: this.lastRowCount,
      error: this.lastError,
      hasApiKey: !!this.getApiKey(),
    };
  }
  
  /**
   * Fetch live prices from MLA
   */
  async fetchPrices(category?: Category, region?: Region): Promise<PricePoint[]> {
    const prices: PricePoint[] = [];
    const now = new Date();
    
    try {
      // Try API first if key is available
      const apiKey = this.getApiKey();
      
      if (apiKey) {
        const apiPrices = await this.fetchFromAPI(apiKey, category, region);
        if (apiPrices.length > 0) {
          this.lastFetch = now;
          this.lastFetchStatus = 'success';
          this.lastRowCount = apiPrices.length;
          this.lastError = null;
          return apiPrices;
        }
      }
      
      // Fallback: Try public data scraping
      const publicPrices = await this.fetchPublicIndicators(category, region);
      if (publicPrices.length > 0) {
        this.lastFetch = now;
        this.lastFetchStatus = 'success';
        this.lastRowCount = publicPrices.length;
        this.lastError = null;
        return publicPrices;
      }
      
      // No data available
      this.lastFetchStatus = 'failed';
      this.lastError = 'No data available from MLA sources';
      return [];
      
    } catch (error) {
      this.lastFetchStatus = 'failed';
      this.lastError = error instanceof Error ? error.message : 'Unknown error';
      console.error('MLAAdapter: Fetch failed', error);
      return [];
    }
  }
  
  /**
   * Fetch from MLA Statistics API (requires subscription)
   */
  private async fetchFromAPI(
    apiKey: string,
    category?: Category,
    region?: Region
  ): Promise<PricePoint[]> {
    const prices: PricePoint[] = [];
    const now = new Date();
    
    // Check cache
    const cacheKey = `api:${category || 'all'}:${region || 'all'}`;
    const cached = this.cache.get(cacheKey);
    if (cached && (now.getTime() - cached.timestamp.getTime()) < this.CACHE_TTL_MS) {
      return cached.data;
    }
    
    try {
      // Fetch EYCI (Eastern Young Cattle Indicator)
      if (!category || category === 'cattle') {
        const eyciData = await this.fetchIndicator(apiKey, 'EYCI');
        if (eyciData) {
          // EYCI covers eastern states
          const easterStates: Region[] = ['NSW', 'VIC', 'QLD', 'SA'];
          for (const r of easterStates) {
            if (!region || region === r) {
              prices.push(createPricePoint(
                eyciData.value,
                r,
                'cattle',
                'saleyard',
                'MLAAdapter',
                85, // High confidence for official indicator
                eyciData.date,
                { 
                  source: 'mla_api',
                  indicator: 'EYCI',
                  unit: eyciData.unit,
                }
              ));
            }
          }
        }
        
        // Fetch WYCI for WA
        if (!region || region === 'WA') {
          const wyciData = await this.fetchIndicator(apiKey, 'WYCI');
          if (wyciData) {
            prices.push(createPricePoint(
              wyciData.value,
              'WA',
              'cattle',
              'saleyard',
              'MLAAdapter',
              80,
              wyciData.date,
              { 
                source: 'mla_api',
                indicator: 'WYCI',
                unit: wyciData.unit,
              }
            ));
          }
        }
      }
      
      // Fetch ESTLI (Eastern States Trade Lamb Indicator)
      if (!category || category === 'lamb') {
        const estliData = await this.fetchIndicator(apiKey, 'ESTLI');
        if (estliData) {
          const easterStates: Region[] = ['NSW', 'VIC', 'QLD', 'SA'];
          for (const r of easterStates) {
            if (!region || region === r) {
              prices.push(createPricePoint(
                estliData.value,
                r,
                'lamb',
                'saleyard',
                'MLAAdapter',
                85,
                estliData.date,
                { 
                  source: 'mla_api',
                  indicator: 'ESTLI',
                  unit: estliData.unit,
                }
              ));
            }
          }
        }
      }
      
      // Cache results
      this.cache.set(cacheKey, { data: prices, timestamp: now });
      
      return prices;
      
    } catch (error) {
      console.error('MLAAdapter: API fetch failed', error);
      return [];
    }
  }
  
  /**
   * Fetch a specific indicator from MLA API
   */
  private async fetchIndicator(
    apiKey: string,
    indicatorCode: string
  ): Promise<{ value: number; date: Date; unit: string } | null> {
    try {
      const response = await fetch(
        `${this.MLA_API_BASE}/indicators/${indicatorCode}/latest`,
        {
          headers: {
            'X-Api-Key': apiKey,
            'Accept': 'application/json',
          },
          signal: AbortSignal.timeout(10000),
        }
      );
      
      if (!response.ok) {
        console.warn(`MLAAdapter: Failed to fetch ${indicatorCode}: ${response.status}`);
        return null;
      }
      
      const data = await response.json();
      
      // Parse MLA API response format
      // Actual format may vary - adjust based on real API docs
      return {
        value: parseFloat(data.value || data.price || data.indicator_value),
        date: new Date(data.date || data.report_date || data.timestamp),
        unit: data.unit || 'c/kg cwt',
      };
      
    } catch (error) {
      console.error(`MLAAdapter: Error fetching ${indicatorCode}`, error);
      return null;
    }
  }
  
  /**
   * Fetch public indicator data (no API key required)
   * Scrapes publicly available market reports
   */
  private async fetchPublicIndicators(
    category?: Category,
    region?: Region
  ): Promise<PricePoint[]> {
    const prices: PricePoint[] = [];
    const now = new Date();
    
    try {
      // Fetch MLA's public market snapshot page
      // Note: This may require adjustment if MLA changes their page structure
      const response = await fetch(this.MLA_REPORTS_URL, {
        headers: {
          'User-Agent': 'StockYield/1.0 (Market Data Aggregator)',
        },
        signal: AbortSignal.timeout(15000),
      });
      
      if (!response.ok) {
        console.warn('MLAAdapter: Failed to fetch public page');
        return [];
      }
      
      const html = await response.text();
      
      // Extract EYCI
      if (!category || category === 'cattle') {
        const eyci = this.parseIndicatorFromHTML(html, 'EYCI');
        if (eyci) {
          const easterStates: Region[] = ['NSW', 'VIC', 'QLD', 'SA'];
          for (const r of easterStates) {
            if (!region || region === r) {
              prices.push(createPricePoint(
                eyci,
                r,
                'cattle',
                'saleyard',
                'MLAAdapter',
                75, // Slightly lower confidence for scraped data
                now,
                { source: 'mla_public', indicator: 'EYCI' }
              ));
            }
          }
        }
      }
      
      // Extract ESTLI
      if (!category || category === 'lamb') {
        const estli = this.parseIndicatorFromHTML(html, 'ESTLI');
        if (estli) {
          const easterStates: Region[] = ['NSW', 'VIC', 'QLD', 'SA'];
          for (const r of easterStates) {
            if (!region || region === r) {
              prices.push(createPricePoint(
                estli,
                r,
                'lamb',
                'saleyard',
                'MLAAdapter',
                75,
                now,
                { source: 'mla_public', indicator: 'ESTLI' }
              ));
            }
          }
        }
      }
      
      return prices;
      
    } catch (error) {
      console.error('MLAAdapter: Public fetch failed', error);
      return [];
    }
  }
  
  /**
   * Parse indicator value from HTML
   */
  private parseIndicatorFromHTML(html: string, indicator: string): number | null {
    // Common patterns for MLA indicator display
    const patterns = [
      // Pattern: "EYCI: 682.5c/kg"
      new RegExp(`${indicator}[:\\s]+([\\d,]+\\.?\\d*)\\s*c/kg`, 'i'),
      // Pattern: "682.5 c/kg cwt" near indicator name
      new RegExp(`${indicator}[^\\d]*([\\d,]+\\.?\\d*)\\s*c`, 'i'),
      // Pattern: JSON data "eyci":682.5
      new RegExp(`"${indicator.toLowerCase()}"\\s*:\\s*([\\d.]+)`, 'i'),
    ];
    
    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match && match[1]) {
        const value = parseFloat(match[1].replace(/,/g, ''));
        if (!isNaN(value) && value > 0 && value < 2000) { // Sanity check
          return value;
        }
      }
    }
    
    return null;
  }
  
  /**
   * Fetch historical data for a date range
   */
  async fetchHistorical(
    startDate: Date,
    endDate: Date,
    category?: Category
  ): Promise<PricePoint[]> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      console.warn('MLAAdapter: API key required for historical data');
      return [];
    }
    
    const prices: PricePoint[] = [];
    
    try {
      const indicators = category === 'cattle' ? ['EYCI', 'WYCI'] :
                         category === 'lamb' ? ['ESTLI'] :
                         ['EYCI', 'WYCI', 'ESTLI'];
      
      for (const indicator of indicators) {
        const response = await fetch(
          `${this.MLA_API_BASE}/indicators/${indicator}/history?` +
          `start=${startDate.toISOString().split('T')[0]}&` +
          `end=${endDate.toISOString().split('T')[0]}`,
          {
            headers: {
              'X-Api-Key': apiKey,
              'Accept': 'application/json',
            },
            signal: AbortSignal.timeout(30000),
          }
        );
        
        if (!response.ok) continue;
        
        const data = await response.json();
        
        // Parse historical series
        // Actual format depends on MLA API - adjust as needed
        for (const point of (data.data || data.values || [])) {
          const cat: Category = indicator.includes('ESTLI') ? 'lamb' : 'cattle';
          const regions: Region[] = indicator === 'WYCI' ? ['WA'] : ['NSW', 'VIC', 'QLD', 'SA'];
          
          for (const r of regions) {
            prices.push(createPricePoint(
              parseFloat(point.value),
              r,
              cat,
              'saleyard',
              'MLAAdapter',
              80,
              new Date(point.date),
              { source: 'mla_api', indicator }
            ));
          }
        }
      }
      
      return prices;
      
    } catch (error) {
      console.error('MLAAdapter: Historical fetch failed', error);
      return [];
    }
  }
  
  /**
   * Run full ingestion cycle
   */
  async ingest(): Promise<IngestionResult> {
    const startTime = Date.now();
    
    try {
      const prices = await this.fetchPrices();
      
      return {
        source: this.name,
        success: prices.length > 0,
        rowsIngested: prices.length,
        errors: prices.length === 0 ? ['No data fetched'] : [],
        timestamp: new Date(),
        durationMs: Date.now() - startTime,
      };
      
    } catch (error) {
      return {
        source: this.name,
        success: false,
        rowsIngested: 0,
        errors: [error instanceof Error ? error.message : 'Unknown error'],
        timestamp: new Date(),
        durationMs: Date.now() - startTime,
      };
    }
  }
}

// Singleton instance
let mlaAdapterInstance: MLAAdapter | null = null;

export function getMLAAdapter(): MLAAdapter {
  if (!mlaAdapterInstance) {
    mlaAdapterInstance = new MLAAdapter();
  }
  return mlaAdapterInstance;
}
