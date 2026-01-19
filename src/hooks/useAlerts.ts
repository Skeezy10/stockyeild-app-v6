'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Alert, PricePoint, ChannelComparison, RegimeState } from '@/lib/types';
import { generateAlerts, sortAlerts } from '@/lib/analysis/alerts';

interface UseAlertsReturn {
  alerts: Alert[];
  unacknowledgedCount: number;
  isLoading: boolean;
  error: string | null;
  acknowledgeAlert: (id: string) => void;
  refreshAlerts: (
    comparisons: ChannelComparison[],
    currentPrices: PricePoint[],
    historicalPrices: PricePoint[],
    regime: RegimeState
  ) => void;
  refresh: () => Promise<void>;
}

export function useAlerts(): UseAlertsReturn {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Store last params for refresh
  const lastParamsRef = useRef<{
    comparisons: ChannelComparison[];
    currentPrices: PricePoint[];
    historicalPrices: PricePoint[];
    regime: RegimeState;
  } | null>(null);
  
  const refreshAlerts = useCallback((
    comparisons: ChannelComparison[],
    currentPrices: PricePoint[],
    historicalPrices: PricePoint[],
    regime: RegimeState
  ) => {
    setIsLoading(true);
    
    // Store params for later refresh
    lastParamsRef.current = { comparisons, currentPrices, historicalPrices, regime };
    
    try {
      const newAlerts = generateAlerts(
        comparisons,
        currentPrices,
        historicalPrices,
        regime
      );
      setAlerts(sortAlerts(newAlerts));
      setError(null);
    } catch (err) {
      console.error('Error generating alerts:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate alerts');
    } finally {
      setIsLoading(false);
    }
  }, []);
  
  // Standalone refresh using last params
  const refresh = useCallback(async () => {
    if (lastParamsRef.current) {
      const { comparisons, currentPrices, historicalPrices, regime } = lastParamsRef.current;
      refreshAlerts(comparisons, currentPrices, historicalPrices, regime);
    }
  }, [refreshAlerts]);
  
  const acknowledgeAlert = useCallback((id: string) => {
    setAlerts(prev => 
      prev.map(alert => 
        alert.id === id ? { ...alert, acknowledged: true } : alert
      )
    );
  }, []);
  
  const unacknowledgedCount = alerts.filter(a => !a.acknowledged).length;
  
  return {
    alerts,
    unacknowledgedCount,
    isLoading,
    error,
    acknowledgeAlert,
    refreshAlerts,
    refresh,
  };
}
