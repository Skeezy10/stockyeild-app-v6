'use client';

import { SuggestedMove, Region, Category } from '@/lib/types';
import { getActionDisplay, formatMagnitude } from '@/lib/analysis/moves';
import { DataHealthIndicator } from '@/components/ui/DataHealthIndicator';
import { PriceBreakdownDisplay } from '@/components/ui/PriceBreakdown';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  AlertTriangle, 
  ChevronDown,
  ChevronUp,
  Info
} from 'lucide-react';
import { useState } from 'react';

interface SuggestedMoveCardProps {
  move: SuggestedMove;
  showBreakdown?: boolean;
}

/**
 * Suggested Move Card - FIX 3
 * Every region/category has a clear actionable recommendation
 */
export function SuggestedMoveCard({ move, showBreakdown = false }: SuggestedMoveCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const actionDisplay = getActionDisplay(move.action);
  
  const ActionIcon = move.action === 'raise' 
    ? TrendingUp 
    : move.action === 'lower' 
    ? TrendingDown 
    : Minus;
  
  return (
    <div className={`border rounded-lg overflow-hidden ${move.provenance.isStale ? 'opacity-75' : ''}`}>
      {/* Header */}
      <div 
        className={`px-4 py-3 ${actionDisplay.bgColor} cursor-pointer`}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Action icon */}
            <div className={`p-2 rounded-full bg-white/50`}>
              <ActionIcon className={`h-5 w-5 ${actionDisplay.color}`} />
            </div>
            
            {/* Region/Category */}
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-900">{move.region}</span>
                <Badge variant="outline" className="text-xs capitalize">
                  {move.category}
                </Badge>
              </div>
              <div className="text-sm text-gray-600 mt-0.5">
                <span className={`font-medium ${actionDisplay.color}`}>
                  {actionDisplay.label}
                </span>
                {' '}
                <span className="font-mono">{formatMagnitude(move.magnitude)}</span>
              </div>
            </div>
          </div>
          
          {/* Right side: confidence & expand */}
          <div className="flex items-center gap-3">
            <DataHealthIndicator provenance={move.provenance} showDetails size="sm" />
            <span className="text-sm text-gray-500">{move.confidence}%</span>
            {isExpanded ? (
              <ChevronUp className="h-4 w-4 text-gray-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-gray-400" />
            )}
          </div>
        </div>
      </div>
      
      {/* Expanded details */}
      {isExpanded && (
        <div className="px-4 py-3 border-t bg-white space-y-3">
          {/* Reasons (max 3) */}
          <div>
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Why
            </div>
            <ul className="space-y-1">
              {move.reasons.map((reason, i) => (
                <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                  <span className="text-gray-400">•</span>
                  {reason}
                </li>
              ))}
            </ul>
          </div>
          
          {/* Confidence note */}
          {move.confidenceNote && (
            <div className="flex items-start gap-2 p-2 bg-amber-50 rounded text-sm text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              {move.confidenceNote}
            </div>
          )}
          
          {/* Price breakdown */}
          {showBreakdown && move.priceBreakdown.effectivePrice > 0 && (
            <div className="pt-2 border-t">
              <PriceBreakdownDisplay 
                breakdown={move.priceBreakdown} 
                provenance={move.provenance}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Suggested Moves Grid - shows all moves in a grid layout
 */
interface SuggestedMovesGridProps {
  moves: SuggestedMove[];
  filter?: {
    category?: Category;
    region?: Region;
  };
}

export function SuggestedMovesGrid({ moves, filter }: SuggestedMovesGridProps) {
  let filtered = moves;
  
  if (filter?.category) {
    const cat = filter.category;
    filtered = filtered.filter(m => m.category === cat);
  }
  if (filter?.region) {
    const reg = filter.region;
    filtered = filtered.filter(m => m.region === reg);
  }
  
  // Group by category
  const cattleMoves = filtered.filter(m => m.category === 'cattle');
  const lambMoves = filtered.filter(m => m.category === 'lamb');
  
  return (
    <div className="space-y-6">
      {cattleMoves.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            Cattle
            <Badge variant="outline">{cattleMoves.length} regions</Badge>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cattleMoves.map(move => (
              <SuggestedMoveCard key={`${move.region}-${move.category}`} move={move} />
            ))}
          </div>
        </div>
      )}
      
      {lambMoves.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            Lamb
            <Badge variant="outline">{lambMoves.length} regions</Badge>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {lambMoves.map(move => (
              <SuggestedMoveCard key={`${move.region}-${move.category}`} move={move} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Compact move summary for dashboard
 */
export function MoveSummaryRow({ move }: { move: SuggestedMove }) {
  const actionDisplay = getActionDisplay(move.action);
  const ActionIcon = move.action === 'raise' 
    ? TrendingUp 
    : move.action === 'lower' 
    ? TrendingDown 
    : Minus;
  
  return (
    <div className={`
      flex items-center justify-between p-2 rounded
      ${actionDisplay.bgColor} ${move.provenance.isStale ? 'opacity-60' : ''}
    `}>
      <div className="flex items-center gap-2">
        <ActionIcon className={`h-4 w-4 ${actionDisplay.color}`} />
        <span className="font-medium">{move.region}</span>
        <Badge variant="outline" className="text-xs capitalize">{move.category}</Badge>
      </div>
      <div className="flex items-center gap-2">
        <span className={`font-mono text-sm ${actionDisplay.color}`}>
          {actionDisplay.label} {formatMagnitude(move.magnitude)}
        </span>
        <DataHealthIndicator provenance={move.provenance} size="sm" />
      </div>
    </div>
  );
}

/**
 * Top moves summary for dashboard
 */
export function TopMovesSummary({ moves }: { moves: SuggestedMove[] }) {
  // Get the most significant moves (largest magnitude)
  const sorted = [...moves].sort((a, b) => {
    const aMag = Math.abs(a.magnitude.max);
    const bMag = Math.abs(b.magnitude.max);
    return bMag - aMag;
  });
  
  const topMoves = sorted.slice(0, 4);
  
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Suggested Moves</CardTitle>
          <a href="/moves" className="text-sm text-blue-600 hover:underline">
            View all
          </a>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {topMoves.map(move => (
            <MoveSummaryRow key={`${move.region}-${move.category}`} move={move} />
          ))}
        </div>
        
        {/* Legend */}
        <div className="mt-4 pt-3 border-t flex items-center gap-4 text-xs text-gray-500">
          <div className="flex items-center gap-1">
            <TrendingUp className="h-3 w-3 text-red-600" />
            <span>Raise: Pay more to secure</span>
          </div>
          <div className="flex items-center gap-1">
            <TrendingDown className="h-3 w-3 text-green-600" />
            <span>Lower: Room to negotiate</span>
          </div>
          <div className="flex items-center gap-1">
            <Minus className="h-3 w-3 text-blue-600" />
            <span>Hold: Stay course</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
