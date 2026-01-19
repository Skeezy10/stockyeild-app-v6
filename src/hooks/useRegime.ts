'use client';

import { useState, useEffect, useCallback } from 'react';
import { RegimeState, PricePoint } from '@/lib/types';
import { detectRegime } from '@/lib/analysis/regime';

interface UseRegimeReturn {
  regime: RegimeState;
  isLoading: boolean;
  error: string | null;
  refreshRegime: (currentPrices: PricePoint[], historicalPrices: PricePoint[]) => void;
}

const defaultRegime: RegimeState = {
  current: 'neutral',
  confidence: 50,
  indicators: [],
  since: new Date(),
  description: 'Loading market data...',
};

export function useRegime(): UseRegimeReturn {
  const [regime, setRegime] = useState<RegimeState>(defaultRegime);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const refreshRegime = useCallback((
    currentPrices: PricePoint[],
    historicalPrices: PricePoint[]
  ) => {
    setIsLoading(true);
    try {
      const detectedRegime = detectRegime(currentPrices, historicalPrices);
      setRegime(detectedRegime);
    } catch (err) {
      console.error('Error detecting regime:', err);
      setError(err instanceof Error ? err.message : 'Failed to detect market regime');
    } finally {
      setIsLoading(false);
    }
  }, []);
  
  return {
    regime,
    isLoading,
    error,
    refreshRegime,
  };
}
