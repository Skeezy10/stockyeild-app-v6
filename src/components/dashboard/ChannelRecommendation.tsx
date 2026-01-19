'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TodayBrief, Region, ChannelRecommendation } from '@/lib/types';
import { CHANNEL_CONFIG, REGION_CONFIG } from '@/lib/constants';
import { formatPrice, getSignalColor, getSignalText, cn } from '@/lib/utils';
import { 
  Beef,
  ArrowRight,
  TrendingDown,
  MapPin
} from 'lucide-react';

interface ChannelRecommendationProps {
  brief: TodayBrief;
}

function RecommendationCard({ 
  category, 
  recommendation,
  region
}: { 
  category: 'cattle' | 'lamb';
  recommendation: ChannelRecommendation & { region: Region };
  region: Region;
}) {
  const channelConfig = CHANNEL_CONFIG[recommendation.preferredChannel];
  const regionConfig = REGION_CONFIG[region];
  
  return (
    <div className="p-4 rounded-lg border bg-card">
      {/* Header with category */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          <div className={cn(
            "p-2 rounded-lg",
            category === 'cattle' ? 'bg-amber-100' : 'bg-violet-100'
          )}>
            <Beef className={cn(
              "h-5 w-5",
              category === 'cattle' ? 'text-amber-700' : 'text-violet-700'
            )} />
          </div>
          <div>
            <h4 className="font-semibold capitalize">{category}</h4>
            <div className="flex items-center text-xs text-muted-foreground">
              <MapPin className="h-3 w-3 mr-1" />
              {regionConfig.name}
            </div>
          </div>
        </div>
        <Badge className={getSignalColor(recommendation.signal)}>
          {getSignalText(recommendation.signal)}
        </Badge>
      </div>
      
      {/* Main recommendation */}
      <div className="flex items-center space-x-3 p-3 bg-muted/50 rounded-lg mb-3">
        <div className="flex-1">
          <p className="text-sm text-muted-foreground">Best Channel Today:</p>
          <p className="text-lg font-bold capitalize" style={{ color: channelConfig.color }}>
            {channelConfig.name}
          </p>
        </div>
        <ArrowRight className="h-5 w-5 text-muted-foreground" />
        <div className="text-right">
          {recommendation.savingsVsGrid > 0 ? (
            <>
              <p className="text-sm text-muted-foreground">Saves vs Grid:</p>
              <p className="text-lg font-bold text-green-600">
                {formatPrice(recommendation.savingsVsGrid)}
              </p>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">vs Grid:</p>
              <p className="text-lg font-bold text-gray-600">
                At parity
              </p>
            </>
          )}
        </div>
      </div>
      
      {/* Reason */}
      <p className="text-sm text-muted-foreground">
        {recommendation.reason}
      </p>
      
      {/* Confidence */}
      <div className="mt-3 flex items-center justify-between text-xs">
        <span className="text-muted-foreground">Confidence:</span>
        <div className="flex items-center space-x-2">
          <div className="w-20 h-2 bg-muted rounded-full overflow-hidden">
            <div 
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${recommendation.confidence}%` }}
            />
          </div>
          <span className="font-medium">{recommendation.confidence}%</span>
        </div>
      </div>
    </div>
  );
}

export function ChannelRecommendationPanel({ brief }: ChannelRecommendationProps) {
  return (
    <Card className="col-span-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl flex items-center space-x-2">
            <TrendingDown className="h-5 w-5 text-green-600" />
            <span>Channel Recommendations</span>
          </CardTitle>
          <Badge variant="outline">Best Buying Opportunities</Badge>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          Which channel offers the best effective price today, by category
        </p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <RecommendationCard 
            category="cattle" 
            recommendation={brief.topRecommendation.cattle}
            region={brief.topRecommendation.cattle.region}
          />
          <RecommendationCard 
            category="lamb" 
            recommendation={brief.topRecommendation.lamb}
            region={brief.topRecommendation.lamb.region}
          />
        </div>
        
        {/* Legend */}
        <div className="mt-4 pt-4 border-t flex flex-wrap gap-4 text-xs text-muted-foreground">
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: CHANNEL_CONFIG.grid.color }} />
            <span>Grid</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: CHANNEL_CONFIG.saleyard.color }} />
            <span>Saleyard</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: CHANNEL_CONFIG.direct.color }} />
            <span>Direct</span>
          </div>
          <span className="ml-auto">Prices in c/kg dressed weight, transport-adjusted</span>
        </div>
      </CardContent>
    </Card>
  );
}
