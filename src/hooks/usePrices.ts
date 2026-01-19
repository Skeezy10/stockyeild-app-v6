'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { PricePoint, ChannelComparison, SparklineData, BasisChartData } from '@/lib/types';
import { buildAllComparisons } from '@/lib/pricing/basis';
import { subDays, format } from 'date-fns';

interface DataStatus {
  isLive: boolean;
  sources: string[];
  lastUpdate: string;
  usingFallback: boolean;
}

interface UsePricesReturn {
  currentPrices: PricePoint[];
  historicalPrices: PricePoint[];
  comparisons: ChannelComparison[];
  sparklineData: {
    eyci: SparklineData[];
    estli: SparklineData[];
  };
  basisChartData: BasisChartData[];
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  dataStatus: DataStatus | null;
  fx: any | null;
  supplySignals: Record<string, any>;
  refresh: () => Promise<void>;
}

export function usePrices(): UsePricesReturn {
  const [currentPrices, setCurrentPrices] = useState<PricePoint[]>([]);
  const [historicalPrices, setHistoricalPrices] = useState<PricePoint[]>([]);
  const [comparisons, setComparisons] = useState<ChannelComparison[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [dataStatus, setDataStatus] = useState<DataStatus | null>(null);
  const [fx, setFx] = useState<any | null>(null);
  const [supplySignals, setSupplySignals] = useState<Record<string, any>>({});
  
  // Prevent duplicate fetches
  const isFetchingRef = useRef(false);
  
  const fetchData = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    
    setIsLoading(true);
    setError(null);
    
    try {
      // Fetch from API (which handles live/mock logic)
      const response = await fetch('/api/prices');
      
      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }
      
      const data = await response.json();
      
      // Parse dates in prices
      const parsedCurrent = (data.currentPrices || []).map((p: any) => ({
        ...p,
        date: new Date(p.date),
      }));
      
      const parsedHistorical = (data.historicalPrices || []).map((p: any) => ({
        ...p,
        date: new Date(p.date),
      }));
      
      setCurrentPrices(parsedCurrent);
      setHistoricalPrices(parsedHistorical);
      setComparisons(data.comparisons || []);
      setLastUpdated(new Date());
      setDataStatus(data.dataStatus || null);
      setFx(data.fx || null);
      setSupplySignals(data.supplySignals || {});
      
    } catch (err) {
      console.error('Error fetching prices:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch prices');
    } finally {
      setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, []);
  
  // Initial fetch
  useEffect(() => {
    fetchData();
  }, []);
  
  // Generate sparkline data from historical prices
  const sparklineData = {
    eyci: generateSparklineData(historicalPrices, 'cattle', 'saleyard', 14),
    estli: generateSparklineData(historicalPrices, 'lamb', 'saleyard', 14),
  };
  
  // Generate basis chart data
  const basisChartData = generateBasisChartData(historicalPrices, 14);
  
  return {
    currentPrices,
    historicalPrices,
    comparisons,
    sparklineData,
    basisChartData,
    isLoading,
    error,
    lastUpdated,
    dataStatus,
    fx,
    supplySignals,
    refresh: fetchData,
  };
}

function generateSparklineData(
  prices: PricePoint[],
  category: string,
  channel: string,
  days: number
): SparklineData[] {
  const data: SparklineData[] = [];
  const now = new Date();
  
  for (let i = days - 1; i >= 0; i--) {
    const date = subDays(now, i);
    const dateStr = format(date, 'yyyy-MM-dd');
    
    // Find prices for this date, category, and channel (use NSW as representative)
    const dayPrices = prices.filter(p => 
      p.category === category &&
      p.channel === channel &&
      p.region === 'NSW' &&
      format(p.date, 'yyyy-MM-dd') === dateStr
    );
    
    if (dayPrices.length > 0) {
      const avgPrice = dayPrices.reduce((sum, p) => sum + p.effectivePrice, 0) / dayPrices.length;
      data.push({
        date: format(date, 'dd MMM'),
        value: Math.round(avgPrice * 10) / 10,
      });
    }
  }
  
  return data;
}

function generateBasisChartData(prices: PricePoint[], days: number): BasisChartData[] {
  const data: BasisChartData[] = [];
  const now = new Date();
  
  for (let i = days - 1; i >= 0; i--) {
    const date = subDays(now, i);
    const dateStr = format(date, 'yyyy-MM-dd');
    
    // Calculate average basis for cattle (NSW as representative)
    const dayPrices = prices.filter(p => 
      p.category === 'cattle' &&
      p.region === 'NSW' &&
      format(p.date, 'yyyy-MM-dd') === dateStr
    );
    
    const gridPrice = dayPrices.find(p => p.channel === 'grid')?.effectivePrice ?? 0;
    const saleyardPrice = dayPrices.find(p => p.channel === 'saleyard')?.effectivePrice ?? 0;
    const directPrice = dayPrices.find(p => p.channel === 'direct')?.effectivePrice ?? 0;
    
    if (gridPrice > 0) {
      data.push({
        date: format(date, 'dd MMM'),
        gridToSaleyard: saleyardPrice > 0 ? Math.round((gridPrice - saleyardPrice) * 10) / 10 : 0,
        gridToDirect: directPrice > 0 ? Math.round((gridPrice - directPrice) * 10) / 10 : 0,
      });
    }
  }
  
  return data;
}
