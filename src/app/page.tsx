'use client';

import { useEffect, useState } from 'react';
import { usePrices } from '@/hooks/usePrices';
import { useRegime } from '@/hooks/useRegime';
import { useAlerts } from '@/hooks/useAlerts';
import { generateSuggestedMoves } from '@/lib/analysis/moves';
import { SuggestedMove, CoverageState, Alert, ChannelComparison, RegimeState } from '@/lib/types';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';

export default function BuyerBriefingPage() {
  const { 
    currentPrices, 
    historicalPrices, 
    comparisons,
    lastUpdated,
    dataStatus,
  } = usePrices();
  
  const { regime, refreshRegime } = useRegime();
  const { alerts, refreshAlerts } = useAlerts();
  const [moves, setMoves] = useState<SuggestedMove[]>([]);
  
  // Refresh regime when prices change
  useEffect(() => {
    if (currentPrices.length > 0) {
      refreshRegime(currentPrices, historicalPrices);
    }
  }, [currentPrices, historicalPrices, refreshRegime]);
  
  // Refresh alerts when data changes
  useEffect(() => {
    if (comparisons.length > 0 && regime) {
      refreshAlerts(comparisons, currentPrices, historicalPrices, regime);
    }
  }, [comparisons, currentPrices, historicalPrices, regime, refreshAlerts]);
  
  // Generate moves
  useEffect(() => {
    if (comparisons.length > 0 && regime) {
      let coverage: CoverageState | undefined;
      try {
        const saved = localStorage.getItem('realityLayer');
        if (saved) {
          const parsed = JSON.parse(saved);
          coverage = { ...parsed, lastUpdated: new Date(parsed.lastUpdated) };
        }
      } catch {}
      
      const newMoves = generateSuggestedMoves(
        comparisons,
        currentPrices,
        historicalPrices,
        regime,
        coverage
      );
      setMoves(newMoves);
    }
  }, [comparisons, currentPrices, historicalPrices, regime]);
  
  // Get primary moves
  const cattleMove = moves.find(m => m.category === 'cattle' && m.region === 'NSW') 
    || moves.find(m => m.category === 'cattle');
  const lambMove = moves.find(m => m.category === 'lamb' && m.region === 'NSW')
    || moves.find(m => m.category === 'lamb');
  
  // Get NSW comparison for channel table
  const nswComparison = comparisons.find(c => c.region === 'NSW' && c.category === 'cattle');
  
  // Get top 3 unacknowledged alerts
  const topAlerts = alerts.filter(a => !a.acknowledged).slice(0, 3);
  
  // Get top 3 moves
  const topMoves = moves.slice(0, 3);
  
  const isLive = dataStatus?.isLive ?? false;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="text-xl font-semibold text-slate-900">
              Stock Yield
            </Link>
            <nav className="flex items-center gap-6 text-sm">
              <Link href="/scanner" className="text-slate-600 hover:text-slate-900">Scanner</Link>
              <Link href="/moves" className="text-slate-600 hover:text-slate-900">Moves</Link>
              <Link href="/alerts" className="text-slate-600 hover:text-slate-900">
                Alerts {alerts.filter(a => !a.acknowledged).length > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 bg-red-100 text-red-700 text-xs rounded-full">
                    {alerts.filter(a => !a.acknowledged).length}
                  </span>
                )}
              </Link>
              <Link href="/grids" className="text-slate-600 hover:text-slate-900">Grids</Link>
              <Link href="/status" className="text-slate-600 hover:text-slate-900">Status</Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        {/* Market Snapshot */}
        <section className="mb-6">
          <MarketSnapshot 
            isLive={isLive}
            lastUpdated={lastUpdated}
            regime={regime}
          />
        </section>

        {/* Main Grid: Position + Channel Comparison */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Defensible Position */}
          <section className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="text-sm font-medium text-slate-500 uppercase tracking-wide mb-4">
              Today's Position
            </h2>
            
            {/* Cattle */}
            <PositionCard 
              category="Cattle"
              move={cattleMove}
              isPrimary
            />
            
            {/* Lamb */}
            {lambMove && (
              <div className="mt-4 pt-4 border-t border-slate-100">
                <PositionCard 
                  category="Lamb"
                  move={lambMove}
                  isPrimary={false}
                />
              </div>
            )}
          </section>

          {/* Channel Comparison */}
          <section className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-medium text-slate-500 uppercase tracking-wide">
                Channel Comparison
              </h2>
              <Link href="/scanner" className="text-xs text-blue-600 hover:underline">
                View all
              </Link>
            </div>
            
            <ChannelTable comparison={nswComparison} />
          </section>
        </div>

        {/* Alerts + Moves Previews */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Alerts Preview */}
          <section className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-medium text-slate-500 uppercase tracking-wide">
                Active Alerts
              </h2>
              <Link href="/alerts" className="text-xs text-blue-600 hover:underline">
                View all
              </Link>
            </div>
            
            <AlertsPreview alerts={topAlerts} />
          </section>

          {/* Top Moves Preview */}
          <section className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-medium text-slate-500 uppercase tracking-wide">
                Top Moves
              </h2>
              <Link href="/moves" className="text-xs text-blue-600 hover:underline">
                View all
              </Link>
            </div>
            
            <MovesPreview moves={topMoves} />
          </section>
        </div>
      </main>
    </div>
  );
}

// ============================================
// MARKET SNAPSHOT
// ============================================

function MarketSnapshot({ 
  isLive, 
  lastUpdated, 
  regime 
}: { 
  isLive: boolean; 
  lastUpdated: Date | null;
  regime: RegimeState;
}) {
  const regimeLabels: Record<string, string> = {
    'supply_driven': 'Supply Tight',
    'demand_driven': 'Demand Strong',
    'fx_driven': 'FX Driven',
    'liquidity_driven': 'Low Liquidity',
    'shock_driven': 'Volatile',
    'neutral': 'Balanced',
  };
  
  const regimeColors: Record<string, string> = {
    'supply_driven': 'bg-amber-100 text-amber-800',
    'demand_driven': 'bg-blue-100 text-blue-800',
    'fx_driven': 'bg-purple-100 text-purple-800',
    'liquidity_driven': 'bg-orange-100 text-orange-800',
    'shock_driven': 'bg-red-100 text-red-800',
    'neutral': 'bg-green-100 text-green-800',
  };
  
  const confidenceLabel = regime.confidence >= 70 ? 'High' : regime.confidence >= 50 ? 'Medium' : 'Low';

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-center gap-4 text-sm">
        {/* Live/Demo Indicator */}
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${isLive ? 'bg-green-500' : 'bg-amber-500'}`} />
          <span className={isLive ? 'text-green-700 font-medium' : 'text-amber-700 font-medium'}>
            {isLive ? 'Live Data' : 'Demo Mode'}
          </span>
        </div>
        
        {/* Divider */}
        <span className="text-slate-300">|</span>
        
        {/* Last Updated */}
        <span className="text-slate-500">
          Updated {lastUpdated ? formatDistanceToNow(lastUpdated, { addSuffix: true }) : 'just now'}
        </span>
        
        {/* Divider */}
        <span className="text-slate-300">|</span>
        
        {/* Regime */}
        <div className="flex items-center gap-2">
          <span className={`px-2 py-0.5 rounded text-xs font-medium ${regimeColors[regime.current] || 'bg-slate-100 text-slate-700'}`}>
            {regimeLabels[regime.current] || 'Unknown'}
          </span>
          <span className="text-slate-500">{confidenceLabel} clarity</span>
        </div>
      </div>
      
      {/* Regime Description */}
      {regime.description && (
        <p className="mt-2 text-sm text-slate-600">{regime.description}</p>
      )}
    </div>
  );
}

// ============================================
// POSITION CARD
// ============================================

function PositionCard({ 
  category, 
  move, 
  isPrimary 
}: { 
  category: string; 
  move: SuggestedMove | undefined; 
  isPrimary: boolean;
}) {
  if (!move) {
    return (
      <div className="text-slate-400 text-sm">Loading {category.toLowerCase()} position...</div>
    );
  }
  
  const actionStyles: Record<string, string> = {
    hold: 'text-blue-700 bg-blue-50',
    raise: 'text-amber-700 bg-amber-50',
    lower: 'text-green-700 bg-green-50',
  };
  
  const actionLabels: Record<string, string> = {
    hold: 'Hold',
    raise: 'Raise Bids',
    lower: 'Lower Bids',
  };
  
  const magnitude = move.action === 'hold' 
    ? null 
    : `${Math.abs(move.magnitude.min)}-${Math.abs(move.magnitude.max)} c/kg`;
  
  const confidenceLabel = move.confidence >= 70 ? 'High' : move.confidence >= 50 ? 'Medium' : 'Low';

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-slate-400 uppercase tracking-wide">{category}</span>
        <span className="text-xs text-slate-500">{confidenceLabel} confidence</span>
      </div>
      
      <div className="flex items-baseline gap-3 mb-3">
        <span className={`px-3 py-1.5 rounded-lg font-semibold ${isPrimary ? 'text-lg' : 'text-base'} ${actionStyles[move.action]}`}>
          {actionLabels[move.action]}
        </span>
        {magnitude && (
          <span className={`text-slate-700 ${isPrimary ? 'text-lg' : 'text-base'}`}>{magnitude}</span>
        )}
      </div>
      
      {/* Reasons - Max 3 */}
      {move.reasons.length > 0 && (
        <ul className="space-y-1">
          {move.reasons.slice(0, 3).map((reason, i) => (
            <li key={i} className="text-sm text-slate-600 flex items-start gap-2">
              <span className="text-slate-400 mt-0.5">-</span>
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      )}
      
      {/* Low confidence warning */}
      {move.confidence < 50 && move.confidenceNote && (
        <p className="mt-2 text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded">
          {move.confidenceNote}
        </p>
      )}
    </div>
  );
}

// ============================================
// CHANNEL TABLE
// ============================================

function ChannelTable({ comparison }: { comparison: ChannelComparison | undefined }) {
  if (!comparison) {
    return (
      <div className="text-slate-400 text-sm">Loading channel data...</div>
    );
  }
  
  const gridPrice = comparison.grid?.effectivePrice;
  const saleyardPrice = comparison.saleyard?.effectivePrice;
  const directPrice = comparison.direct?.effectivePrice;
  
  const bestChannel = comparison.recommendation?.preferredChannel;
  const spread = comparison.basisGridToSaleyard;
  
  const channels = [
    { name: 'Grid', price: gridPrice, channel: 'grid' as const },
    { name: 'Saleyard', price: saleyardPrice, channel: 'saleyard' as const },
    { name: 'Direct', price: directPrice, channel: 'direct' as const },
  ];

  return (
    <div>
      <p className="text-xs text-slate-500 mb-3">NSW Cattle - Transport Adjusted (c/kg)</p>
      
      <div className="space-y-2">
        {channels.map(({ name, price, channel }) => (
          <div 
            key={channel}
            className={`flex items-center justify-between p-2 rounded ${
              bestChannel === channel ? 'bg-green-50 border border-green-200' : 'bg-slate-50'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-700">{name}</span>
              {bestChannel === channel && (
                <span className="text-xs text-green-700 font-medium">Best</span>
              )}
            </div>
            <span className={`font-mono text-sm ${bestChannel === channel ? 'text-green-700 font-semibold' : 'text-slate-600'}`}>
              {price ? price.toFixed(0) : '-'}
            </span>
          </div>
        ))}
      </div>
      
      {/* Spread */}
      {spread !== null && spread !== undefined && (
        <div className="mt-3 pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-500">Grid-Saleyard Spread</span>
            <span className={`font-mono ${spread > 0 ? 'text-green-600' : spread < 0 ? 'text-red-600' : 'text-slate-600'}`}>
              {spread > 0 ? '+' : ''}{spread.toFixed(0)} c/kg
            </span>
          </div>
        </div>
      )}
      
      {/* Recommendation reason */}
      {comparison.recommendation?.reason && (
        <p className="mt-2 text-xs text-slate-500">{comparison.recommendation.reason}</p>
      )}
    </div>
  );
}

// ============================================
// ALERTS PREVIEW
// ============================================

function AlertsPreview({ alerts }: { alerts: Alert[] }) {
  if (alerts.length === 0) {
    return (
      <div className="text-sm text-slate-400 py-4 text-center">
        No active alerts
      </div>
    );
  }
  
  const severityStyles: Record<string, string> = {
    critical: 'border-l-red-500 bg-red-50',
    warning: 'border-l-amber-500 bg-amber-50',
    info: 'border-l-blue-500 bg-blue-50',
  };

  return (
    <div className="space-y-2">
      {alerts.map((alert) => (
        <div 
          key={alert.id}
          className={`p-3 rounded-r border-l-4 ${severityStyles[alert.severity] || 'border-l-slate-300 bg-slate-50'}`}
        >
          <p className="text-sm font-medium text-slate-900">{alert.title}</p>
          <p className="text-xs text-slate-600 mt-1">{alert.suggestedAction}</p>
        </div>
      ))}
    </div>
  );
}

// ============================================
// MOVES PREVIEW
// ============================================

function MovesPreview({ moves }: { moves: SuggestedMove[] }) {
  if (moves.length === 0) {
    return (
      <div className="text-sm text-slate-400 py-4 text-center">
        No moves available
      </div>
    );
  }
  
  const actionStyles: Record<string, string> = {
    hold: 'bg-blue-100 text-blue-700',
    raise: 'bg-amber-100 text-amber-700',
    lower: 'bg-green-100 text-green-700',
  };

  return (
    <div className="space-y-2">
      {moves.map((move, i) => (
        <div key={i} className="flex items-center justify-between p-2 bg-slate-50 rounded">
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded text-xs font-medium ${actionStyles[move.action]}`}>
              {move.action.charAt(0).toUpperCase() + move.action.slice(1)}
            </span>
            <span className="text-sm text-slate-700">
              {move.category.charAt(0).toUpperCase() + move.category.slice(1)} - {move.region}
            </span>
          </div>
          {move.action !== 'hold' && (
            <span className="text-xs text-slate-500 font-mono">
              {Math.abs(move.magnitude.min)}-{Math.abs(move.magnitude.max)}c
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
