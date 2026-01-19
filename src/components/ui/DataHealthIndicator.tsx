'use client';

import { DataProvenance, DataHealth } from '@/lib/types';
import { formatDistanceToNow } from 'date-fns';
import { AlertTriangle, CheckCircle, XCircle, Clock, Info } from 'lucide-react';
import { useState } from 'react';

interface DataHealthIndicatorProps {
  provenance: DataProvenance;
  showDetails?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Data Health Indicator - FIX 1
 * Shows data freshness and provenance at a glance
 * Green = live & fresh, Amber = stale, Red = fallback
 */
export function DataHealthIndicator({ 
  provenance, 
  showDetails = false,
  size = 'sm' 
}: DataHealthIndicatorProps) {
  const [isHovered, setIsHovered] = useState(false);
  
  const iconSize = size === 'sm' ? 'h-3 w-3' : size === 'md' ? 'h-4 w-4' : 'h-5 w-5';
  const textSize = size === 'sm' ? 'text-xs' : size === 'md' ? 'text-sm' : 'text-base';
  
  const healthConfig = {
    live: {
      icon: <CheckCircle className={`${iconSize} text-green-600`} />,
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200',
      textColor: 'text-green-700',
      label: 'Live',
    },
    stale: {
      icon: <AlertTriangle className={`${iconSize} text-amber-600`} />,
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
      textColor: 'text-amber-700',
      label: 'Stale',
    },
    fallback: {
      icon: <XCircle className={`${iconSize} text-red-600`} />,
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200',
      textColor: 'text-red-700',
      label: 'Fallback',
    },
  };
  
  const config = healthConfig[provenance.health];
  
  return (
    <div 
      className="relative inline-block"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Compact indicator */}
      <div className={`
        inline-flex items-center gap-1 px-1.5 py-0.5 rounded 
        ${config.bgColor} ${config.borderColor} border
      `}>
        {config.icon}
        {showDetails && (
          <span className={`${textSize} font-medium ${config.textColor}`}>
            {config.label}
          </span>
        )}
      </div>
      
      {/* Hover tooltip with full provenance */}
      {isHovered && (
        <div className="absolute z-50 bottom-full left-0 mb-1 w-64 p-3 bg-white rounded-lg shadow-lg border text-left">
          <div className="space-y-2">
            {/* Health status */}
            <div className="flex items-center justify-between">
              <span className={`font-semibold ${config.textColor}`}>
                {config.label} Data
              </span>
              <span className="text-xs text-gray-500">
                {provenance.confidence}% confidence
              </span>
            </div>
            
            {/* Source */}
            <div className="text-xs">
              <span className="text-gray-500">Source:</span>{' '}
              <span className="font-medium">{provenance.source}</span>
            </div>
            
            {/* Age */}
            <div className="text-xs">
              <span className="text-gray-500">Updated:</span>{' '}
              <span className="font-medium">
                {formatDistanceToNow(provenance.lastUpdated, { addSuffix: true })}
              </span>
              <span className="text-gray-400 ml-1">({provenance.ageMinutes} min ago)</span>
            </div>
            
            {/* Warning for stale/fallback */}
            {provenance.isStale && (
              <div className="mt-2 p-2 bg-amber-50 rounded text-xs text-amber-800">
                <AlertTriangle className="h-3 w-3 inline mr-1" />
                Data may not reflect current market. Confidence reduced.
              </div>
            )}
            
            {provenance.isFallback && (
              <div className="mt-2 p-2 bg-red-50 rounded text-xs text-red-800">
                <XCircle className="h-3 w-3 inline mr-1" />
                Using fallback data. Live feed unavailable.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Inline provenance text - for showing next to values
 */
export function ProvenanceText({ provenance }: { provenance: DataProvenance }) {
  return (
    <span className={`text-xs ${provenance.isStale ? 'text-amber-600' : 'text-gray-400'}`}>
      {provenance.source} · {formatDistanceToNow(provenance.lastUpdated, { addSuffix: true })}
    </span>
  );
}

/**
 * Stale data wrapper - greys out stale content
 */
export function StaleWrapper({ 
  provenance, 
  children 
}: { 
  provenance: DataProvenance; 
  children: React.ReactNode;
}) {
  return (
    <div className={provenance.isStale ? 'opacity-60' : ''}>
      {children}
      {provenance.isStale && (
        <div className="text-xs text-amber-600 mt-1 flex items-center gap-1">
          <Clock className="h-3 w-3" />
          Data is {provenance.ageMinutes} minutes old
        </div>
      )}
    </div>
  );
}

/**
 * System-wide health banner
 */
export function SystemHealthBanner({ 
  isLive, 
  staleSources,
  fallbackSources 
}: { 
  isLive: boolean;
  staleSources: string[];
  fallbackSources: string[];
}) {
  if (isLive && staleSources.length === 0 && fallbackSources.length === 0) {
    return (
      <div className="bg-green-50 border-b border-green-200 px-4 py-2">
        <div className="flex items-center gap-2 text-green-800 text-sm">
          <CheckCircle className="h-4 w-4" />
          <span><strong>Live Data</strong> — All feeds operational</span>
        </div>
      </div>
    );
  }
  
  if (fallbackSources.length > 0) {
    return (
      <div className="bg-red-50 border-b border-red-200 px-4 py-2">
        <div className="flex items-center gap-2 text-red-800 text-sm">
          <XCircle className="h-4 w-4" />
          <span>
            <strong>Fallback Active</strong> — Using simulated data for: {fallbackSources.join(', ')}
          </span>
        </div>
      </div>
    );
  }
  
  if (staleSources.length > 0) {
    return (
      <div className="bg-amber-50 border-b border-amber-200 px-4 py-2">
        <div className="flex items-center gap-2 text-amber-800 text-sm">
          <AlertTriangle className="h-4 w-4" />
          <span>
            <strong>Stale Data</strong> — Delayed updates from: {staleSources.join(', ')}
          </span>
        </div>
      </div>
    );
  }
  
  return null;
}
