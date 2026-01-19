'use client';

import { PriceBreakdown, DataProvenance } from '@/lib/types';
import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Calculator, Truck, Scale } from 'lucide-react';
import { DataHealthIndicator } from './DataHealthIndicator';

interface PriceBreakdownDisplayProps {
  breakdown: PriceBreakdown;
  provenance: DataProvenance;
  showExpanded?: boolean;
}

/**
 * Price Breakdown Display - FIX 4
 * Makes the maths unarguable by showing all components
 * Click/hover to inspect full calculation
 */
export function PriceBreakdownDisplay({ 
  breakdown, 
  provenance,
  showExpanded = false 
}: PriceBreakdownDisplayProps) {
  const [isExpanded, setIsExpanded] = useState(showExpanded);
  
  return (
    <div className="relative">
      {/* Main price with click to expand */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 text-left hover:bg-gray-50 rounded px-2 py-1 -mx-2 -my-1 transition-colors"
      >
        <span className="font-mono text-lg font-bold">
          {breakdown.effectivePrice.toFixed(0)}c
        </span>
        <span className="text-xs text-gray-500">/kg</span>
        <DataHealthIndicator provenance={provenance} size="sm" />
        {isExpanded ? (
          <ChevronUp className="h-4 w-4 text-gray-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-gray-400" />
        )}
      </button>
      
      {/* Expanded breakdown */}
      {isExpanded && (
        <div className="mt-2 p-3 bg-gray-50 rounded-lg border text-sm space-y-3">
          {/* Calculation */}
          <div>
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1">
              <Calculator className="h-3 w-3" />
              Price Calculation
            </div>
            <div className="space-y-1 font-mono text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Base Price</span>
                <span>{breakdown.basePrice.toFixed(1)}c/kg</span>
              </div>
              <div className="flex justify-between text-blue-700">
                <span>+ Freight Adjustment</span>
                <span>+{breakdown.freightAdjustment.toFixed(1)}c/kg</span>
              </div>
              {breakdown.conversionFactor !== 1 && (
                <div className="flex justify-between text-purple-700">
                  <span>× Conversion ({(breakdown.conversionFactor * 100).toFixed(0)}%)</span>
                  <span>×{breakdown.conversionFactor.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold border-t pt-1 mt-1">
                <span>= Effective Price</span>
                <span>{breakdown.effectivePrice.toFixed(1)}c/kg</span>
              </div>
            </div>
          </div>
          
          {/* Assumptions */}
          <div>
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1">
              <Truck className="h-3 w-3" />
              Freight Assumptions
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-500">Distance:</span>
                <span>{breakdown.assumptions.distance}km</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Rate:</span>
                <span>${breakdown.assumptions.freightRate.toFixed(2)}/km</span>
              </div>
              {breakdown.assumptions.dressingPct && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Dressing %:</span>
                  <span>{breakdown.assumptions.dressingPct}%</span>
                </div>
              )}
              {breakdown.assumptions.weightBand && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Weight Band:</span>
                  <span>{breakdown.assumptions.weightBand}</span>
                </div>
              )}
            </div>
          </div>
          
          {/* Sanity check warning */}
          {!breakdown.sanityCheck.isNormal && breakdown.sanityCheck.warning && (
            <div className="flex items-start gap-2 p-2 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{breakdown.sanityCheck.warning}</span>
            </div>
          )}
          {breakdown.sanityCheck.isNormal && breakdown.sanityCheck.warning && (
            <div className="flex items-start gap-2 p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-800">
              <Scale className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{breakdown.sanityCheck.warning}</span>
            </div>
          )}
          
          {/* Admin edit hint */}
          <p className="text-xs text-gray-400">
            Assumptions can be adjusted in Admin - Transport Settings
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Compact price with hover breakdown
 */
export function PriceWithBreakdown({ 
  breakdown, 
  provenance,
  className = ''
}: PriceBreakdownDisplayProps & { className?: string }) {
  const [showTooltip, setShowTooltip] = useState(false);
  
  return (
    <div 
      className={`relative inline-block ${className}`}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      {/* Main price */}
      <span className={`
        font-mono font-medium cursor-help
        ${provenance.isStale ? 'text-gray-400' : ''}
      `}>
        {breakdown.effectivePrice.toFixed(0)}c
      </span>
      
      {/* Hover tooltip */}
      {showTooltip && (
        <div className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-72">
          <div className="bg-white rounded-lg shadow-xl border p-3 text-sm">
            {/* Header */}
            <div className="flex items-center justify-between mb-2 pb-2 border-b">
              <span className="font-semibold">Price Breakdown</span>
              <DataHealthIndicator provenance={provenance} showDetails size="sm" />
            </div>
            
            {/* Calculation */}
            <div className="space-y-1 font-mono text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Base Price</span>
                <span>{breakdown.basePrice.toFixed(1)}c</span>
              </div>
              <div className="flex justify-between text-blue-600">
                <span>+ Freight</span>
                <span>+{breakdown.freightAdjustment.toFixed(1)}c</span>
              </div>
              <div className="flex justify-between font-bold border-t pt-1">
                <span>= Effective</span>
                <span>{breakdown.effectivePrice.toFixed(1)}c/kg</span>
              </div>
            </div>
            
            {/* Source */}
            <div className="mt-2 pt-2 border-t text-xs text-gray-500">
              Source: {provenance.source}
            </div>
            
            {/* Warning */}
            {breakdown.sanityCheck.warning && (
              <div className="mt-2 p-2 bg-amber-50 rounded text-xs text-amber-700">
                {breakdown.sanityCheck.warning}
              </div>
            )}
          </div>
          {/* Arrow */}
          <div className="absolute left-1/2 -translate-x-1/2 -bottom-1 w-2 h-2 bg-white border-r border-b transform rotate-45"></div>
        </div>
      )}
    </div>
  );
}
