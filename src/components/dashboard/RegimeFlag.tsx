'use client';

import { Card, CardContent } from '@/components/ui/card';
import { RegimeState } from '@/lib/types';
import { REGIME_DESCRIPTIONS } from '@/lib/constants';
import { formatRelativeTime } from '@/lib/utils';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Droplets,
  Zap,
  Minus
} from 'lucide-react';

interface RegimeFlagProps {
  regime: RegimeState | null;
}

function RegimeIcon({ regime }: { regime: string }) {
  const className = "h-8 w-8";
  switch (regime) {
    case 'supply_driven':
      return <TrendingDown className={className} />;
    case 'demand_driven':
      return <TrendingUp className={className} />;
    case 'fx_driven':
      return <DollarSign className={className} />;
    case 'liquidity_driven':
      return <Droplets className={className} />;
    case 'shock_driven':
      return <Zap className={className} />;
    default:
      return <Minus className={className} />;
  }
}

/**
 * Market Regime Flag - PROMINENT BANNER
 * Shows the dominant market force driving prices
 */
export function RegimeFlag({ regime }: RegimeFlagProps) {
  if (!regime) {
    return (
      <Card className="bg-gray-100">
        <CardContent className="pt-6">
          <p className="text-gray-500 text-center">Loading regime...</p>
        </CardContent>
      </Card>
    );
  }

  const config = REGIME_DESCRIPTIONS[regime.current] ?? REGIME_DESCRIPTIONS.neutral;
  
  // Determine background color based on regime
  const bgColor = config.color || '#6b7280';
  
  return (
    <Card 
      className="overflow-hidden border-0 shadow-lg"
      style={{ backgroundColor: bgColor }}
    >
      <CardContent className="pt-6 pb-6">
        <div className="flex items-center gap-4">
          {/* Icon */}
          <div className="p-3 rounded-full bg-white/20 text-white">
            <RegimeIcon regime={regime.current} />
          </div>
          
          {/* Content */}
          <div className="flex-1 text-white">
            <div className="flex items-center gap-3">
              <span className="text-white/70 text-sm font-medium uppercase tracking-wide">
                Market Regime
              </span>
              <span className="px-2 py-0.5 bg-white/20 rounded text-xs font-medium">
                {regime.confidence}% confidence
              </span>
            </div>
            <h3 className="text-2xl font-bold mt-1">
              {config.title}
            </h3>
            <p className="text-white/90 text-sm mt-2 leading-relaxed">
              {config.buyerImplication}
            </p>
          </div>
        </div>
        
        {/* Time indicator */}
        <div className="mt-4 pt-3 border-t border-white/20">
          <p className="text-white/70 text-xs">
            Regime active since {formatRelativeTime(regime.since)}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
