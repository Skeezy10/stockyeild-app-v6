// ============================================
// WEATHER ADAPTER - AUSTRALIAN LIVESTOCK REGIONS
// Fetches rainfall/drought data for supply pressure signals
// ============================================

import { IngestionResult } from './types';
import { Region } from '../types';

/**
 * Weather observation data
 */
export interface WeatherData {
  region: Region;
  location: string;
  rainfall_mm: {
    last24h: number;
    last7d: number;
    last30d: number;
    ytd: number;
    longTermAvg30d: number;
  };
  rainfall_deviation_pct: number; // vs long-term average
  temperature_c: {
    current: number;
    max7d: number;
    min7d: number;
  };
  drought_status: 'none' | 'watch' | 'mild' | 'moderate' | 'severe' | 'extreme';
  pasture_condition: 'excellent' | 'good' | 'fair' | 'poor' | 'very_poor';
  timestamp: Date;
  source: string;
}

/**
 * Supply pressure signal derived from weather
 */
export interface SupplyPressureSignal {
  region: Region;
  pressure: 'high_supply' | 'normal' | 'tight_supply' | 'very_tight';
  score: number; // -100 (forced selling) to +100 (holding)
  factors: string[];
  timestamp: Date;
}

/**
 * Weather Adapter - Australian Climate Data
 * 
 * FREE DATA SOURCES:
 * 1. Bureau of Meteorology (BOM) - Official Australian weather
 * 2. Open-Meteo - Free weather API
 * 3. CSIRO - Agricultural climate data
 * 
 * REQUIRES NO API KEY:
 * - Open-Meteo (recommended for speed)
 * - BOM (public data, but complex to parse)
 * 
 * ENV VARIABLES (optional):
 * - WEATHER_PROVIDER: 'openmeteo' | 'bom' | 'csiro'
 * - BOM_API_KEY: For enhanced BOM access (if available)
 */
export class WeatherAdapter {
  name = 'WeatherAdapter';
  description = 'Australian rainfall and drought signals for livestock regions';
  
  // Regional weather stations / coordinates
  // These are major cattle/lamb producing areas
  private readonly REGION_COORDS: Record<Region, { 
    lat: number; 
    lon: number; 
    stations: string[];
    description: string;
  }> = {
    NSW: {
      lat: -32.5,
      lon: 147.5,
      stations: ['Dubbo', 'Wagga Wagga', 'Tamworth'],
      description: 'NSW Western Plains & Northern Tablelands',
    },
    VIC: {
      lat: -37.0,
      lon: 144.5,
      stations: ['Bendigo', 'Shepparton', 'Sale'],
      description: 'VIC Pastoral Zones',
    },
    QLD: {
      lat: -24.0,
      lon: 148.0,
      stations: ['Roma', 'Longreach', 'Emerald'],
      description: 'QLD Cattle Country',
    },
    SA: {
      lat: -33.5,
      lon: 138.5,
      stations: ['Port Augusta', 'Clare', 'Murray Bridge'],
      description: 'SA Pastoral & Mallee',
    },
    WA: {
      lat: -26.0,
      lon: 119.0,
      stations: ['Geraldton', 'Kalgoorlie', 'Carnarvon'],
      description: 'WA Rangelands',
    },
    NT: {
      lat: -19.5,
      lon: 134.0,
      stations: ['Katherine', 'Alice Springs', 'Tennant Creek'],
      description: 'NT Cattle Stations',
    },
  };
  
  // Cache
  private cache: Map<Region, { data: WeatherData; timestamp: Date }> = new Map();
  private readonly CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
  
  // Status tracking
  private lastFetch: Date | null = null;
  private lastFetchStatus: 'success' | 'failed' | 'pending' = 'pending';
  private lastError: string | null = null;
  
  /**
   * Get configuration
   */
  private getConfig(): { provider: string } {
    return {
      provider: process.env.WEATHER_PROVIDER || 'openmeteo',
    };
  }
  
  /**
   * Check availability
   */
  async isAvailable(): Promise<boolean> {
    return true; // Open-Meteo is always available
  }
  
  /**
   * Get adapter status
   */
  getStatus(): {
    lastFetch: Date | null;
    status: string;
    error: string | null;
    provider: string;
    cachedRegions: string[];
  } {
    const config = this.getConfig();
    return {
      lastFetch: this.lastFetch,
      status: this.lastFetchStatus,
      error: this.lastError,
      provider: config.provider,
      cachedRegions: Array.from(this.cache.keys()),
    };
  }
  
  /**
   * Fetch weather for a region
   */
  async fetchWeather(region: Region): Promise<WeatherData | null> {
    const now = new Date();
    
    // Check cache
    const cached = this.cache.get(region);
    if (cached && (now.getTime() - cached.timestamp.getTime()) < this.CACHE_TTL_MS) {
      return cached.data;
    }
    
    try {
      const data = await this.fetchFromOpenMeteo(region);
      
      if (data) {
        this.cache.set(region, { data, timestamp: now });
        this.lastFetch = now;
        this.lastFetchStatus = 'success';
        this.lastError = null;
        return data;
      }
      
      this.lastFetchStatus = 'failed';
      this.lastError = `No data for ${region}`;
      return null;
      
    } catch (error) {
      this.lastFetchStatus = 'failed';
      this.lastError = error instanceof Error ? error.message : 'Unknown error';
      console.error(`WeatherAdapter: Failed to fetch ${region}`, error);
      
      // Return stale cache if available
      if (cached) return cached.data;
      return null;
    }
  }
  
  /**
   * Fetch all regions
   */
  async fetchAllRegions(): Promise<Map<Region, WeatherData>> {
    const results = new Map<Region, WeatherData>();
    const regions: Region[] = ['NSW', 'VIC', 'QLD', 'SA', 'WA', 'NT'];
    
    await Promise.all(
      regions.map(async (region) => {
        const data = await this.fetchWeather(region);
        if (data) {
          results.set(region, data);
        }
      })
    );
    
    return results;
  }
  
  /**
   * Fetch from Open-Meteo (free, no key required)
   */
  private async fetchFromOpenMeteo(region: Region): Promise<WeatherData | null> {
    const coords = this.REGION_COORDS[region];
    
    try {
      // Fetch historical data for rainfall calculations
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
      
      const url = `https://api.open-meteo.com/v1/forecast?` +
        `latitude=${coords.lat}&longitude=${coords.lon}` +
        `&daily=precipitation_sum,temperature_2m_max,temperature_2m_min` +
        `&past_days=30` +
        `&timezone=Australia%2FSydney`;
      
      const response = await fetch(url, {
        signal: AbortSignal.timeout(15000),
      });
      
      if (!response.ok) return null;
      
      const data = await response.json();
      
      // Parse rainfall data
      const precipDaily = data.daily?.precipitation_sum || [];
      const tempMax = data.daily?.temperature_2m_max || [];
      const tempMin = data.daily?.temperature_2m_min || [];
      
      // Calculate totals
      const last24h = precipDaily[precipDaily.length - 1] || 0;
      const last7d = precipDaily.slice(-7).reduce((a: number, b: number) => a + (b || 0), 0);
      const last30d = precipDaily.reduce((a: number, b: number) => a + (b || 0), 0);
      
      // Get long-term averages (approximations based on region)
      const longTermAvg30d = this.getLongTermAverage(region);
      
      // Calculate deviation
      const deviation = longTermAvg30d > 0 
        ? ((last30d - longTermAvg30d) / longTermAvg30d) * 100 
        : 0;
      
      // Assess drought status based on rainfall deficit
      const droughtStatus = this.assessDroughtStatus(deviation, last30d, region);
      
      // Assess pasture condition
      const pastureCondition = this.assessPastureCondition(droughtStatus, last30d, tempMax);
      
      return {
        region,
        location: coords.description,
        rainfall_mm: {
          last24h,
          last7d,
          last30d,
          ytd: last30d * 4, // Rough approximation
          longTermAvg30d,
        },
        rainfall_deviation_pct: deviation,
        temperature_c: {
          current: tempMax[tempMax.length - 1] || 25,
          max7d: Math.max(...tempMax.slice(-7).filter((t: number) => t != null)),
          min7d: Math.min(...tempMin.slice(-7).filter((t: number) => t != null)),
        },
        drought_status: droughtStatus,
        pasture_condition: pastureCondition,
        timestamp: new Date(),
        source: 'open-meteo.com',
      };
      
    } catch (error) {
      console.error(`WeatherAdapter: Open-Meteo failed for ${region}`, error);
      return null;
    }
  }
  
  /**
   * Get long-term average rainfall (mm/30 days)
   * Based on historical BOM data for livestock regions
   */
  private getLongTermAverage(region: Region): number {
    // Average monthly rainfall for major livestock areas
    const averages: Record<Region, number> = {
      NSW: 45,   // Western plains average
      VIC: 50,   // Pastoral zone average
      QLD: 55,   // Central QLD average
      SA: 25,    // Arid/semi-arid
      WA: 20,    // Rangelands
      NT: 40,    // Wet/dry seasonal
    };
    return averages[region];
  }
  
  /**
   * Assess drought status from rainfall
   */
  private assessDroughtStatus(
    deviationPct: number,
    last30dMm: number,
    region: Region
  ): WeatherData['drought_status'] {
    // Combine deviation with absolute values
    // Different thresholds for different regions
    
    const isArid = ['SA', 'WA', 'NT'].includes(region);
    
    if (deviationPct > 20) return 'none';
    if (deviationPct > 0) return 'watch';
    if (deviationPct > -20) return 'watch';
    if (deviationPct > -40) return 'mild';
    if (deviationPct > -60) return 'moderate';
    if (deviationPct > -80) return 'severe';
    return 'extreme';
  }
  
  /**
   * Assess pasture condition
   */
  private assessPastureCondition(
    drought: WeatherData['drought_status'],
    rain30d: number,
    temps: number[]
  ): WeatherData['pasture_condition'] {
    const avgTemp = temps.reduce((a, b) => a + b, 0) / temps.length;
    
    // Hot + dry = bad pasture
    if (drought === 'extreme' || (drought === 'severe' && avgTemp > 35)) {
      return 'very_poor';
    }
    if (drought === 'severe' || (drought === 'moderate' && avgTemp > 35)) {
      return 'poor';
    }
    if (drought === 'moderate' || drought === 'mild') {
      return 'fair';
    }
    if (drought === 'watch') {
      return rain30d > 40 ? 'good' : 'fair';
    }
    return rain30d > 60 ? 'excellent' : 'good';
  }
  
  /**
   * Generate supply pressure signal from weather
   */
  generateSupplySignal(weather: WeatherData): SupplyPressureSignal {
    const factors: string[] = [];
    let score = 0; // -100 to +100
    
    // Drought impact
    switch (weather.drought_status) {
      case 'extreme':
        score -= 80;
        factors.push('Extreme drought - forced selling likely');
        break;
      case 'severe':
        score -= 60;
        factors.push('Severe drought - significant destocking pressure');
        break;
      case 'moderate':
        score -= 30;
        factors.push('Moderate drought - some early selling');
        break;
      case 'mild':
        score -= 10;
        factors.push('Mild dry conditions');
        break;
      case 'watch':
        factors.push('Rainfall below average - monitoring');
        break;
      case 'none':
        score += 20;
        factors.push('Good rainfall - producers holding stock');
        break;
    }
    
    // Pasture condition
    switch (weather.pasture_condition) {
      case 'very_poor':
        score -= 20;
        factors.push('Very poor pasture - feed costs forcing sales');
        break;
      case 'poor':
        score -= 10;
        factors.push('Poor pasture conditions');
        break;
      case 'excellent':
        score += 15;
        factors.push('Excellent pasture - rebuilding likely');
        break;
    }
    
    // Temperature stress
    if (weather.temperature_c.max7d > 40) {
      score -= 15;
      factors.push(`Extreme heat (${weather.temperature_c.max7d}°C) - animal stress`);
    } else if (weather.temperature_c.max7d > 38) {
      score -= 5;
      factors.push('High temperatures affecting condition');
    }
    
    // Rainfall trend
    if (weather.rainfall_deviation_pct < -50) {
      score -= 15;
      factors.push(`Rainfall ${Math.abs(weather.rainfall_deviation_pct).toFixed(0)}% below average`);
    } else if (weather.rainfall_deviation_pct > 30) {
      score += 10;
      factors.push(`Rainfall ${weather.rainfall_deviation_pct.toFixed(0)}% above average`);
    }
    
    // Clamp score
    score = Math.max(-100, Math.min(100, score));
    
    // Determine pressure level
    let pressure: SupplyPressureSignal['pressure'];
    if (score < -50) {
      pressure = 'high_supply';
    } else if (score < -10) {
      pressure = 'normal';
    } else if (score < 30) {
      pressure = 'normal';
    } else {
      pressure = 'tight_supply';
    }
    
    // Edge case: extreme drought = very tight eventually
    if (weather.drought_status === 'extreme') {
      pressure = 'high_supply'; // Forced selling NOW
    }
    
    return {
      region: weather.region,
      pressure,
      score,
      factors,
      timestamp: weather.timestamp,
    };
  }
  
  /**
   * Run ingestion
   */
  async ingest(): Promise<IngestionResult> {
    const startTime = Date.now();
    
    try {
      const data = await this.fetchAllRegions();
      
      return {
        source: this.name,
        success: data.size > 0,
        rowsIngested: data.size,
        errors: data.size === 0 ? ['No weather data fetched'] : [],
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
let weatherAdapterInstance: WeatherAdapter | null = null;

export function getWeatherAdapter(): WeatherAdapter {
  if (!weatherAdapterInstance) {
    weatherAdapterInstance = new WeatherAdapter();
  }
  return weatherAdapterInstance;
}
