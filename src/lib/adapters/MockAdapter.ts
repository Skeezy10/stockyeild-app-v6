// ============================================
// MOCK DATA ADAPTER
// Generates realistic demo data for immediate use
// ============================================

import { DataAdapter } from './types';
import { PricePoint, Region, Category, Channel } from '../types';
import { 
  REGIONS, 
  CATEGORIES, 
  CHANNELS, 
  BASELINE_PRICES, 
  VOLATILITY 
} from '../constants';
import { createPricePoint } from '../pricing/calculator';
import { subDays, subHours } from 'date-fns';

export class MockAdapter implements DataAdapter {
  name = 'MockAdapter';
  description = 'Generates realistic mock data for demo purposes';
  
  // Seed for reproducible randomness
  private seed: number;
  
  constructor(seed?: number) {
    this.seed = seed ?? Date.now();
  }
  
  async isAvailable(): Promise<boolean> {
    return true; // Always available
  }
  
  async fetchPrices(category?: Category, region?: Region): Promise<PricePoint[]> {
    const prices: PricePoint[] = [];
    const now = new Date();
    
    const regions = region ? [region] : REGIONS;
    const categories = category ? [category] : CATEGORIES;
    
    for (const r of regions) {
      for (const cat of categories) {
        for (const channel of CHANNELS) {
          // Generate current price
          const basePrice = this.generatePrice(cat, channel, r);
          const confidence = this.generateConfidence(channel);
          
          // Randomize the timestamp slightly (within last few hours)
          const hoursAgo = Math.random() * 4;
          const priceDate = subHours(now, hoursAgo);
          
          prices.push(createPricePoint(
            basePrice,
            r,
            cat,
            channel,
            this.name,
            confidence,
            priceDate,
            { mock: true, seed: this.seed }
          ));
        }
      }
    }
    
    return prices;
  }
  
  /**
   * Generate historical prices for charts and analysis
   */
  async fetchHistoricalPrices(
    days: number = 30,
    category?: Category,
    region?: Region
  ): Promise<PricePoint[]> {
    const prices: PricePoint[] = [];
    const now = new Date();
    
    const regions = region ? [region] : REGIONS;
    const categories = category ? [category] : CATEGORIES;
    
    for (let d = 0; d < days; d++) {
      const date = subDays(now, d);
      
      for (const r of regions) {
        for (const cat of categories) {
          for (const channel of CHANNELS) {
            // Generate price with some trend and noise
            const basePrice = this.generateHistoricalPrice(cat, channel, r, d, days);
            const confidence = this.generateConfidence(channel);
            
            prices.push(createPricePoint(
              basePrice,
              r,
              cat,
              channel,
              this.name,
              confidence,
              date,
              { mock: true, day: d }
            ));
          }
        }
      }
    }
    
    return prices;
  }
  
  /**
   * Generate a realistic current price
   */
  private generatePrice(
    category: Category,
    channel: Channel,
    region: Region
  ): number {
    const base = BASELINE_PRICES[category][channel];
    const volatility = VOLATILITY[category];
    
    // Add regional variation
    // WA and NT typically have lower prices due to distance from major markets
    let regionalFactor = 1.0;
    if (region === 'WA') regionalFactor = 0.94;
    else if (region === 'NT') regionalFactor = 0.92;
    else if (region === 'QLD') regionalFactor = 0.98;
    else if (region === 'SA') regionalFactor = 0.99;
    
    // Add some randomness
    const noise = (this.random() - 0.5) * 2 * volatility * base;
    
    // Final price
    const price = base * regionalFactor + noise;
    
    return Math.round(price * 10) / 10;
  }
  
  /**
   * Generate historical price with trend
   */
  private generateHistoricalPrice(
    category: Category,
    channel: Channel,
    region: Region,
    daysAgo: number,
    totalDays: number
  ): number {
    const currentPrice = this.generatePrice(category, channel, region);
    
    // Add a trend component (prices generally trending down for the demo - good for buyers)
    const trendFactor = 1 + (daysAgo / totalDays) * 0.08; // 8% higher 30 days ago
    
    // Add daily noise
    const dailyNoise = (this.seededRandom(daysAgo) - 0.5) * 20;
    
    // Add a cyclical component (weekly pattern)
    const weeklyPattern = Math.sin((daysAgo * 2 * Math.PI) / 7) * 5;
    
    const price = currentPrice * trendFactor + dailyNoise + weeklyPattern;
    
    return Math.round(price * 10) / 10;
  }
  
  /**
   * Generate confidence score based on channel
   */
  private generateConfidence(channel: Channel): number {
    // Grid data is most reliable, saleyard next, direct is variable
    const baseConfidence = {
      grid: 85,
      saleyard: 75,
      direct: 60,
    };
    
    const noise = (this.random() - 0.5) * 20;
    const confidence = baseConfidence[channel] + noise;
    
    return Math.round(Math.min(100, Math.max(30, confidence)));
  }
  
  /**
   * Simple random number generator
   */
  private random(): number {
    return Math.random();
  }
  
  /**
   * Seeded random for reproducible results
   */
  private seededRandom(offset: number = 0): number {
    const x = Math.sin(this.seed + offset) * 10000;
    return x - Math.floor(x);
  }
}

// Singleton instance for app-wide use
let mockAdapterInstance: MockAdapter | null = null;

export function getMockAdapter(): MockAdapter {
  if (!mockAdapterInstance) {
    mockAdapterInstance = new MockAdapter();
  }
  return mockAdapterInstance;
}

/**
 * Generate a complete set of demo data for initial app load
 */
export async function generateDemoData(): Promise<{
  currentPrices: PricePoint[];
  historicalPrices: PricePoint[];
}> {
  const adapter = getMockAdapter();
  
  const [currentPrices, historicalPrices] = await Promise.all([
    adapter.fetchPrices(),
    adapter.fetchHistoricalPrices(30),
  ]);
  
  return { currentPrices, historicalPrices };
}
