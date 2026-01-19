'use client';

import { useState, useEffect, useCallback } from 'react';
import { usePrices } from '@/hooks/usePrices';
import { useRegime } from '@/hooks/useRegime';
import { generateSuggestedMoves } from '@/lib/analysis/moves';
import { SuggestedMove, CoverageState } from '@/lib/types';
import { SuggestedMovesGrid, TopMovesSummary } from '@/components/moves/SuggestedMoves';
import { RealityLayerPanel, RealityLayerSummary } from '@/components/moves/RealityLayer';
import { SystemHealthBanner } from '@/components/ui/DataHealthIndicator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  RefreshCw, 
  Clock, 
  ArrowRight,
  TrendingUp,
  Filter,
  Settings
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import Link from 'next/link';

export default function MovesPage() {
  const { 
    currentPrices, 
    historicalPrices, 
    comparisons,
    lastUpdated,
    dataStatus,
    refresh 
  } = usePrices();
  const { regime } = useRegime();
  
  const [moves, setMoves] = useState<SuggestedMove[]>([]);
  const [coverage, setCoverage] = useState<CoverageState>({
    weeklyKillTarget: 1000,
    currentCoverage: 65,
    urgency: 'comfortable',
    lastUpdated: new Date(),
  });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showRealityLayer, setShowRealityLayer] = useState(false);
  
  // Generate moves when data changes
  useEffect(() => {
    if (comparisons.length > 0 && regime) {
      const newMoves = generateSuggestedMoves(
        comparisons,
        currentPrices,
        historicalPrices,
        regime,
        coverage
      );
      setMoves(newMoves);
    }
  }, [comparisons, currentPrices, historicalPrices, regime, coverage]);
  
  // Load coverage from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('realityLayer');
    if (saved) {
      const parsed = JSON.parse(saved);
      setCoverage({
        ...parsed,
        lastUpdated: new Date(parsed.lastUpdated),
      });
    }
  }, []);
  
  // Refresh handler
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await refresh();
    setTimeout(() => setIsRefreshing(false), 500);
  }, [refresh]);
  
  // Handle coverage change
  const handleCoverageChange = useCallback((newCoverage: CoverageState) => {
    setCoverage(newCoverage);
  }, []);
  
  // Determine data health for banner
  const staleSources: string[] = [];
  const fallbackSources: string[] = [];
  
  if (dataStatus?.usingFallback) {
    fallbackSources.push('Market Data');
  }
  
  // Filter moves
  const filteredMoves = categoryFilter === 'all' 
    ? moves 
    : moves.filter(m => m.category === categoryFilter);
  
  // Summary stats
  const raiseMoves = filteredMoves.filter(m => m.action === 'raise').length;
  const lowerMoves = filteredMoves.filter(m => m.action === 'lower').length;
  const holdMoves = filteredMoves.filter(m => m.action === 'hold').length;
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Data Health Banner */}
      <SystemHealthBanner 
        isLive={dataStatus?.isLive || false}
        staleSources={staleSources}
        fallbackSources={fallbackSources}
      />
      
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <TrendingUp className="h-8 w-8" />
              Suggested Moves
            </h1>
            <p className="text-gray-600 mt-1">
              Actionable recommendations for every region and category
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Clock className="h-4 w-4" />
              <span>Updated {lastUpdated ? formatDistanceToNow(lastUpdated, { addSuffix: true }) : 'just now'}</span>
            </div>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-sm bg-white border rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
        
        {/* Reality Layer Toggle & Summary */}
        <div className="flex items-center justify-between p-4 bg-white rounded-lg border">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-gray-700">Your Position:</span>
            <RealityLayerSummary coverage={coverage} />
          </div>
          <button
            onClick={() => setShowRealityLayer(!showRealityLayer)}
            className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
          >
            <Settings className="h-4 w-4" />
            {showRealityLayer ? 'Hide Settings' : 'Adjust Constraints'}
          </button>
        </div>
        
        {/* Reality Layer Panel (collapsible) */}
        {showRealityLayer && (
          <RealityLayerPanel 
            onCoverageChange={handleCoverageChange}
            initialCoverage={coverage}
          />
        )}
        
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4">
          <Card className="bg-red-50 border-red-200">
            <CardContent className="pt-4">
              <div className="text-3xl font-bold text-red-700">{raiseMoves}</div>
              <div className="text-sm text-red-600">Raise Bids</div>
            </CardContent>
          </Card>
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="pt-4">
              <div className="text-3xl font-bold text-blue-700">{holdMoves}</div>
              <div className="text-sm text-blue-600">Hold Position</div>
            </CardContent>
          </Card>
          <Card className="bg-green-50 border-green-200">
            <CardContent className="pt-4">
              <div className="text-3xl font-bold text-green-700">{lowerMoves}</div>
              <div className="text-sm text-green-600">Room to Lower</div>
            </CardContent>
          </Card>
        </div>
        
        {/* Filter */}
        <div className="flex items-center gap-4">
          <Filter className="h-4 w-4 text-gray-400" />
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="cattle">Cattle Only</SelectItem>
              <SelectItem value="lamb">Lamb Only</SelectItem>
            </SelectContent>
          </Select>
          <span className="text-sm text-gray-500">
            Showing {filteredMoves.length} recommendations
          </span>
        </div>
        
        {/* Moves Grid */}
        <SuggestedMovesGrid 
          moves={filteredMoves}
        />
        
        {/* Important Notes */}
        <Card className="bg-gray-50">
          <CardContent className="pt-4">
            <div className="text-sm text-gray-600 space-y-2">
              <p><strong>How to use these recommendations:</strong></p>
              <ul className="list-disc list-inside space-y-1 text-gray-500">
                <li>Click any card to see full reasoning and price breakdown</li>
                <li>Recommendations are adjusted for your urgency and coverage settings</li>
                <li>WA & NT data is signal-only - verify before acting</li>
                <li>These are suggestions, not instructions - apply your market knowledge</li>
              </ul>
            </div>
          </CardContent>
        </Card>
        
        {/* Navigation */}
        <div className="flex justify-between items-center text-sm">
          <Link href="/" className="text-blue-600 hover:underline flex items-center gap-1">
            Back to Dashboard
          </Link>
          <Link href="/scanner" className="text-blue-600 hover:underline flex items-center gap-1">
            Channel Scanner <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
