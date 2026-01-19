'use client';

import { Card, CardContent } from '@/components/ui/card';
import { TodayBrief } from '@/lib/types';
import { 
  TrendingUp, 
  TrendingDown,
  Minus,
  Target, 
  AlertTriangle, 
  Eye,
  DollarSign
} from 'lucide-react';

interface TodayBriefPanelProps {
  brief: TodayBrief;
}

/**
 * The Today Brief is the DOMINANT element on the dashboard.
 * It answers 5 questions a buyer needs in under 10 seconds:
 * 1. What changed?
 * 2. Why it matters?
 * 3. Which channel looks cheapest?
 * 4. Where is confidence low?
 * 5. What to watch next?
 */
export function TodayBriefPanel({ brief }: TodayBriefPanelProps) {
  const insights = generateFiveBullets(brief);
  
  return (
    <Card className="lg:col-span-2 border-2 border-gray-200 shadow-lg">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Today's Brief</h2>
          <span className={`text-xs px-2 py-1 rounded font-medium ${
            brief.dataFreshness === 'live' 
              ? 'bg-green-100 text-green-700' 
              : brief.dataFreshness === 'recent' 
              ? 'bg-yellow-100 text-yellow-700' 
              : 'bg-red-100 text-red-700'
          }`}>
            {brief.dataFreshness === 'live' ? '🟢 Live' : brief.dataFreshness === 'recent' ? '🟡 Recent' : '🔴 Stale'}
          </span>
        </div>
        
        <div className="space-y-3">
          {insights.map((insight, index) => (
            <div 
              key={index}
              className={`flex items-start gap-3 p-3 rounded-lg border ${insight.bgColor} ${insight.borderColor}`}
            >
              <div className={`shrink-0 p-1.5 rounded-full ${insight.iconBg}`}>
                {insight.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5">
                  {insight.label}
                </p>
                <p className={`text-sm ${insight.textColor}`}>
                  {insight.text}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

interface Insight {
  label: string;
  text: string;
  icon: React.ReactNode;
  bgColor: string;
  borderColor: string;
  iconBg: string;
  textColor: string;
}

function generateFiveBullets(brief: TodayBrief): Insight[] {
  const cattleRec = brief.topRecommendation.cattle;
  const lambRec = brief.topRecommendation.lamb;
  
  const marketDirection = brief.marketSentiment === 'bullish' 
    ? 'Prices trending down — buying conditions improving'
    : brief.marketSentiment === 'bearish'
    ? 'Prices trending up — costs rising'
    : 'Prices stable — no major moves this week';
  
  const regimeText = brief.regime.current === 'supply_driven'
    ? 'High supply in market. Good time to negotiate volume.'
    : brief.regime.current === 'demand_driven'
    ? 'Strong buyer competition. Lock in supply early.'
    : brief.regime.current === 'fx_driven'
    ? 'Currency moving prices. Export competition changing.'
    : brief.regime.current === 'liquidity_driven'
    ? 'Thin trading volumes. Price discovery unreliable.'
    : brief.regime.current === 'shock_driven'
    ? 'Unusual event affecting market. Proceed carefully.'
    : 'Normal conditions. Trade on quality and relationship.';
  
  const cheapestCattle = cattleRec.savingsVsGrid > 0 
    ? `Cattle: ${cattleRec.preferredChannel} in ${cattleRec.region} (${cattleRec.savingsVsGrid.toFixed(0)}c under grid)`
    : 'Cattle: Grid is competitive';
  const cheapestLamb = lambRec.savingsVsGrid > 0
    ? `Lamb: ${lambRec.preferredChannel} in ${lambRec.region} (${lambRec.savingsVsGrid.toFixed(0)}c under grid)`
    : 'Lamb: Grid is competitive';
  const cheapestText = `${cheapestCattle}. ${cheapestLamb}.`;
  
  const lowConfidenceAreas: string[] = [];
  if (cattleRec.confidence < 60) lowConfidenceAreas.push(`Cattle in ${cattleRec.region}`);
  if (lambRec.confidence < 60) lowConfidenceAreas.push(`Lamb in ${lambRec.region}`);
  if (brief.dataFreshness === 'stale') lowConfidenceAreas.push('Overall data is stale');
  lowConfidenceAreas.push('WA & NT saleyard prices are signals only');
  
  const confidenceText = lowConfidenceAreas.length > 1
    ? `${lowConfidenceAreas.slice(0, -1).join(', ')}. ${lowConfidenceAreas[lowConfidenceAreas.length - 1]}.`
    : lowConfidenceAreas[0] + '.';
  
  const watchText = brief.regime.current === 'shock_driven'
    ? 'Wait for market to stabilize before major decisions.'
    : brief.marketSentiment === 'bearish'
    ? 'Watch for price resistance. May be short-term pressure.'
    : brief.marketSentiment === 'bullish'
    ? 'Consider accelerating purchases while prices are soft.'
    : 'No urgent signals. Review channel spreads weekly.';

  return [
    {
      label: '1. What Changed',
      text: marketDirection,
      icon: brief.marketSentiment === 'bullish' 
        ? <TrendingDown className="h-4 w-4 text-green-600" />
        : brief.marketSentiment === 'bearish'
        ? <TrendingUp className="h-4 w-4 text-red-600" />
        : <Minus className="h-4 w-4 text-gray-500" />,
      bgColor: brief.marketSentiment === 'bullish' ? 'bg-green-50' : brief.marketSentiment === 'bearish' ? 'bg-red-50' : 'bg-gray-50',
      borderColor: brief.marketSentiment === 'bullish' ? 'border-green-200' : brief.marketSentiment === 'bearish' ? 'border-red-200' : 'border-gray-200',
      iconBg: brief.marketSentiment === 'bullish' ? 'bg-green-100' : brief.marketSentiment === 'bearish' ? 'bg-red-100' : 'bg-gray-100',
      textColor: 'text-gray-900 font-medium',
    },
    {
      label: '2. Why It Matters',
      text: regimeText,
      icon: <Target className="h-4 w-4 text-blue-600" />,
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      iconBg: 'bg-blue-100',
      textColor: 'text-gray-800',
    },
    {
      label: '3. Cheapest Channel Today',
      text: cheapestText,
      icon: <DollarSign className="h-4 w-4 text-emerald-600" />,
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
      iconBg: 'bg-emerald-100',
      textColor: 'text-gray-900 font-medium',
    },
    {
      label: '4. Low Confidence Areas',
      text: confidenceText,
      icon: <AlertTriangle className="h-4 w-4 text-amber-600" />,
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
      iconBg: 'bg-amber-100',
      textColor: 'text-amber-800',
    },
    {
      label: '5. What to Watch',
      text: watchText,
      icon: <Eye className="h-4 w-4 text-purple-600" />,
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-200',
      iconBg: 'bg-purple-100',
      textColor: 'text-gray-800',
    },
  ];
}
