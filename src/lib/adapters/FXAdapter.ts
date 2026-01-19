// ============================================
// FX ADAPTER - LIVE AUD/USD FEED
// Fetches real-time currency data for export competitiveness
// ============================================

import { IngestionResult } from './types';

/**
 * Exchange Rate Data
 */
export interface FXData {
  pair: string;          // e.g., 'AUD/USD'
  rate: number;          // e.g., 0.6523
  change24h: number;     // e.g., -0.0034
  changePct24h: number;  // e.g., -0.52
  timestamp: Date;
  source: string;
}

/**
 * FX Adapter - Live Currency Feeds
 * 
 * FREE DATA SOURCES (no API key required):
 * 1. Exchange Rate API (exchangerate-api.com) - free tier
 * 2. Open Exchange Rates (free tier with attribution)
 * 3. RBA (Reserve Bank of Australia) - official but delayed
 * 
 * PREMIUM SOURCES (API key required):
 * 1. Alpha Vantage (free tier available)
 * 2. Fixer.io
 * 3. XE.com
 * 
 * ENV VARIABLES:
 * - FX_API_KEY: Optional API key for premium provider
 * - FX_PROVIDER: 'exchangerate' | 'openexchange' | 'alphavantage' | 'rba'
 */
export class FXAdapter {
  name = 'FXAdapter';
  description = 'Live AUD/USD exchange rate for export competitiveness';
  
  // Provider endpoints
  private readonly PROVIDERS = {
    // Free, no key required
    exchangerate: 'https://api.exchangerate-api.com/v4/latest/AUD',
    // Free tier, key optional
    openexchange: 'https://openexchangerates.org/api/latest.json',
    // Requires free API key
    alphavantage: 'https://www.alphavantage.co/query',
    // Official RBA rates (delayed)
    rba: 'https://www.rba.gov.au/statistics/tables/csv/f11-data.csv',
  };
  
  // Cache
  private cache: { data: FXData | null; timestamp: Date | null } = {
    data: null,
    timestamp: null,
  };
  private readonly CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
  
  // Status tracking
  private lastFetch: Date | null = null;
  private lastFetchStatus: 'success' | 'failed' | 'pending' = 'pending';
  private lastError: string | null = null;
  
  /**
   * Get configured provider and API key
   */
  private getConfig(): { provider: string; apiKey: string | null } {
    return {
      provider: process.env.FX_PROVIDER || 'exchangerate',
      apiKey: process.env.FX_API_KEY || process.env.ALPHA_VANTAGE_API_KEY || null,
    };
  }
  
  /**
   * Check if adapter is available
   */
  async isAvailable(): Promise<boolean> {
    return true; // Always available with free fallback
  }
  
  /**
   * Get adapter status
   */
  getStatus(): {
    lastFetch: Date | null;
    status: string;
    error: string | null;
    provider: string;
    cachedRate: number | null;
  } {
    const config = this.getConfig();
    return {
      lastFetch: this.lastFetch,
      status: this.lastFetchStatus,
      error: this.lastError,
      provider: config.provider,
      cachedRate: this.cache.data?.rate || null,
    };
  }
  
  /**
   * Fetch current AUD/USD rate
   */
  async fetchRate(): Promise<FXData | null> {
    const now = new Date();
    
    // Check cache
    if (this.cache.data && this.cache.timestamp) {
      const age = now.getTime() - this.cache.timestamp.getTime();
      if (age < this.CACHE_TTL_MS) {
        return this.cache.data;
      }
    }
    
    const config = this.getConfig();
    
    try {
      let data: FXData | null = null;
      
      switch (config.provider) {
        case 'alphavantage':
          data = await this.fetchFromAlphaVantage(config.apiKey);
          break;
        case 'openexchange':
          data = await this.fetchFromOpenExchange(config.apiKey);
          break;
        case 'rba':
          data = await this.fetchFromRBA();
          break;
        case 'exchangerate':
        default:
          data = await this.fetchFromExchangeRateAPI();
          break;
      }
      
      if (data) {
        this.cache = { data, timestamp: now };
        this.lastFetch = now;
        this.lastFetchStatus = 'success';
        this.lastError = null;
        return data;
      }
      
      // Try fallback providers
      console.warn('FXAdapter: Primary provider failed, trying fallbacks');
      
      if (config.provider !== 'exchangerate') {
        data = await this.fetchFromExchangeRateAPI();
        if (data) {
          this.cache = { data, timestamp: now };
          this.lastFetch = now;
          this.lastFetchStatus = 'success';
          this.lastError = null;
          return data;
        }
      }
      
      this.lastFetchStatus = 'failed';
      this.lastError = 'All FX providers failed';
      return null;
      
    } catch (error) {
      this.lastFetchStatus = 'failed';
      this.lastError = error instanceof Error ? error.message : 'Unknown error';
      console.error('FXAdapter: Fetch failed', error);
      
      // Return stale cache if available
      if (this.cache.data) {
        console.warn('FXAdapter: Returning stale cached data');
        return this.cache.data;
      }
      
      return null;
    }
  }
  
  /**
   * Free Exchange Rate API (no key required)
   */
  private async fetchFromExchangeRateAPI(): Promise<FXData | null> {
    try {
      const response = await fetch(this.PROVIDERS.exchangerate, {
        signal: AbortSignal.timeout(10000),
      });
      
      if (!response.ok) return null;
      
      const data = await response.json();
      
      // Format: { "base": "AUD", "rates": { "USD": 0.6523 }, "time_last_updated": 1234567890 }
      const usdRate = data.rates?.USD;
      if (!usdRate) return null;
      
      return {
        pair: 'AUD/USD',
        rate: usdRate,
        change24h: 0, // Not provided by this API
        changePct24h: 0,
        timestamp: new Date(data.time_last_updated * 1000 || Date.now()),
        source: 'exchangerate-api.com',
      };
      
    } catch (error) {
      console.error('FXAdapter: ExchangeRate API failed', error);
      return null;
    }
  }
  
  /**
   * Open Exchange Rates (free tier)
   */
  private async fetchFromOpenExchange(apiKey: string | null): Promise<FXData | null> {
    try {
      const url = apiKey 
        ? `${this.PROVIDERS.openexchange}?app_id=${apiKey}`
        : this.PROVIDERS.openexchange;
      
      const response = await fetch(url, {
        signal: AbortSignal.timeout(10000),
      });
      
      if (!response.ok) return null;
      
      const data = await response.json();
      
      // Convert from USD base to AUD/USD
      const audRate = data.rates?.AUD;
      if (!audRate) return null;
      
      const audUsd = 1 / audRate;
      
      return {
        pair: 'AUD/USD',
        rate: audUsd,
        change24h: 0,
        changePct24h: 0,
        timestamp: new Date(data.timestamp * 1000),
        source: 'openexchangerates.org',
      };
      
    } catch (error) {
      console.error('FXAdapter: Open Exchange Rates failed', error);
      return null;
    }
  }
  
  /**
   * Alpha Vantage (requires free API key)
   */
  private async fetchFromAlphaVantage(apiKey: string | null): Promise<FXData | null> {
    if (!apiKey) {
      console.warn('FXAdapter: Alpha Vantage requires API key');
      return null;
    }
    
    try {
      const url = `${this.PROVIDERS.alphavantage}?function=CURRENCY_EXCHANGE_RATE&from_currency=AUD&to_currency=USD&apikey=${apiKey}`;
      
      const response = await fetch(url, {
        signal: AbortSignal.timeout(10000),
      });
      
      if (!response.ok) return null;
      
      const data = await response.json();
      const rateData = data['Realtime Currency Exchange Rate'];
      
      if (!rateData) return null;
      
      return {
        pair: 'AUD/USD',
        rate: parseFloat(rateData['5. Exchange Rate']),
        change24h: 0, // Would need separate call for historical
        changePct24h: 0,
        timestamp: new Date(rateData['6. Last Refreshed']),
        source: 'alphavantage.co',
      };
      
    } catch (error) {
      console.error('FXAdapter: Alpha Vantage failed', error);
      return null;
    }
  }
  
  /**
   * RBA Official Rates (delayed, but authoritative)
   */
  private async fetchFromRBA(): Promise<FXData | null> {
    try {
      // RBA provides CSV data, but it's quite heavy
      // For speed, we'll use a simpler approach with their JSON API if available
      // Note: RBA rates are typically end-of-day previous day
      
      const response = await fetch(
        'https://api.rba.gov.au/statistics/tables/f11',
        {
          headers: { 'Accept': 'application/json' },
          signal: AbortSignal.timeout(15000),
        }
      );
      
      if (!response.ok) return null;
      
      const data = await response.json();
      
      // Find AUD/USD in the series
      // RBA format varies - this is illustrative
      const usdSeries = data.observations?.find(
        (o: any) => o.series_id?.includes('FXRUSD')
      );
      
      if (!usdSeries) return null;
      
      return {
        pair: 'AUD/USD',
        rate: parseFloat(usdSeries.value),
        change24h: 0,
        changePct24h: 0,
        timestamp: new Date(usdSeries.date),
        source: 'rba.gov.au (official)',
      };
      
    } catch (error) {
      console.error('FXAdapter: RBA fetch failed', error);
      return null;
    }
  }
  
  /**
   * Get market impact assessment based on FX movement
   */
  assessMarketImpact(fxData: FXData): {
    impact: 'positive' | 'negative' | 'neutral';
    magnitude: 'low' | 'medium' | 'high';
    explanation: string;
  } {
    const changePct = fxData.changePct24h;
    
    // For Australian meat exporters:
    // Weaker AUD (lower rate) = more competitive exports = higher demand
    // Stronger AUD (higher rate) = less competitive = lower demand
    
    let impact: 'positive' | 'negative' | 'neutral';
    let magnitude: 'low' | 'medium' | 'high';
    let explanation: string;
    
    if (Math.abs(changePct) < 0.2) {
      impact = 'neutral';
      magnitude = 'low';
      explanation = 'AUD/USD stable. No significant export competitiveness change.';
    } else if (changePct < -1) {
      impact = 'positive'; // Weaker AUD = good for exporters = more demand
      magnitude = Math.abs(changePct) > 2 ? 'high' : 'medium';
      explanation = `AUD down ${Math.abs(changePct).toFixed(1)}%. Export markets more competitive. Expect upward price pressure.`;
    } else if (changePct < 0) {
      impact = 'positive';
      magnitude = 'low';
      explanation = `AUD slightly weaker (${Math.abs(changePct).toFixed(1)}%). Mildly supportive for prices.`;
    } else if (changePct > 1) {
      impact = 'negative'; // Stronger AUD = bad for exporters = less demand
      magnitude = changePct > 2 ? 'high' : 'medium';
      explanation = `AUD up ${changePct.toFixed(1)}%. Exports less competitive. May see downward price pressure.`;
    } else {
      impact = 'negative';
      magnitude = 'low';
      explanation = `AUD slightly stronger (+${changePct.toFixed(1)}%). Minor headwind for exports.`;
    }
    
    return { impact, magnitude, explanation };
  }
  
  /**
   * Run ingestion
   */
  async ingest(): Promise<IngestionResult> {
    const startTime = Date.now();
    
    try {
      const data = await this.fetchRate();
      
      return {
        source: this.name,
        success: data !== null,
        rowsIngested: data ? 1 : 0,
        errors: data ? [] : ['Failed to fetch FX rate'],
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

// Singleton
let fxAdapterInstance: FXAdapter | null = null;

export function getFXAdapter(): FXAdapter {
  if (!fxAdapterInstance) {
    fxAdapterInstance = new FXAdapter();
  }
  return fxAdapterInstance;
}
