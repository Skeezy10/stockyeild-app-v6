'use client';

import { useState } from 'react';
import { ProcurementInsight, BehaviourClassification } from '@/lib/procurement-history';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Lightbulb,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Clock,
  Users,
  Shuffle,
  ChevronDown,
  ChevronUp,
  Info,
  History,
  Shield,
  AlertCircle
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

// ============================================
// INSIGHT CARD COMPONENT
// ============================================

interface InsightCardProps {
  insight: ProcurementInsight;
  compact?: boolean;
}

/**
 * Single insight card
 * Displays observational insights WITHOUT recommendations
 */
export function InsightCard({ insight, compact = false }: InsightCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const { icon: Icon, bgColor, borderColor, textColor } = getInsightStyle(insight);
  
  if (compact) {
    return (
      <div 
        className={`p-3 rounded-lg border ${borderColor} ${bgColor} cursor-pointer hover:shadow-sm transition-shadow`}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-start gap-3">
          <Icon className={`h-4 w-4 ${textColor} mt-0.5 shrink-0`} />
          <div className="flex-1 min-w-0">
            <p className={`text-sm font-medium ${textColor}`}>{insight.title}</p>
            <p className="text-xs text-gray-600 mt-1 line-clamp-2">
              {insight.observation}
            </p>
          </div>
          <ClassificationBadge classification={insight.classification} small />
        </div>
        
        {isExpanded && (
          <div className="mt-3 pt-3 border-t border-gray-200">
            <p className="text-xs text-gray-600 mb-2">{insight.historicalContext}</p>
            <div className="flex items-center gap-3 text-xs text-gray-500">
              <span className="flex items-center gap-1">
                <History className="h-3 w-3" />
                {insight.sampleSize} transactions
              </span>
              <span className="flex items-center gap-1">
                <Shield className="h-3 w-3" />
                {insight.confidence}% confidence
              </span>
            </div>
          </div>
        )}
      </div>
    );
  }
  
  return (
    <Card className={`${borderColor} border-l-4 ${insight.type === 'warning' ? 'shadow-md' : ''}`}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className={`p-2 rounded-lg ${bgColor}`}>
              <Icon className={`h-5 w-5 ${textColor}`} />
            </div>
            <div>
              <CardTitle className="text-base">{insight.title}</CardTitle>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="outline" className="text-xs capitalize">
                  {insight.category}
                </Badge>
                <ClassificationBadge classification={insight.classification} />
              </div>
            </div>
          </div>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 hover:bg-gray-100 rounded"
          >
            {isExpanded ? (
              <ChevronUp className="h-4 w-4 text-gray-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-gray-400" />
            )}
          </button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Observation (always visible) */}
        <p className="text-sm text-gray-700 leading-relaxed">
          {insight.observation}
        </p>
        
        {/* Historical context (always visible) */}
        <p className="text-sm text-gray-500 mt-2 italic">
          {insight.historicalContext}
        </p>
        
        {/* Expanded details */}
        {isExpanded && (
          <div className="mt-4 pt-4 border-t space-y-3">
            {/* Implication if present */}
            {insight.implication && (
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Implication:</strong> {insight.implication}
                </p>
              </div>
            )}
            
            {/* Evidence summary */}
            {insight.evidenceSummary && (
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase mb-1">
                  How this was determined
                </p>
                <p className="text-sm text-gray-600">{insight.evidenceSummary}</p>
              </div>
            )}
            
            {/* Relevance context */}
            {insight.relevantTo && (
              <div className="flex flex-wrap gap-2">
                {insight.relevantTo.channel && (
                  <Badge variant="secondary" className="text-xs">
                    Channel: {insight.relevantTo.channel}
                  </Badge>
                )}
                {insight.relevantTo.supplier && (
                  <Badge variant="secondary" className="text-xs">
                    Supplier: {insight.relevantTo.supplier}
                  </Badge>
                )}
                {insight.relevantTo.region && (
                  <Badge variant="secondary" className="text-xs">
                    Region: {insight.relevantTo.region}
                  </Badge>
                )}
                {insight.relevantTo.regime && (
                  <Badge variant="secondary" className="text-xs">
                    Regime: {insight.relevantTo.regime.replace('_', ' ')}
                  </Badge>
                )}
              </div>
            )}
            
            {/* Metadata */}
            <div className="flex items-center justify-between text-xs text-gray-400 pt-2">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1">
                  <History className="h-3 w-3" />
                  Based on {insight.sampleSize} transactions
                </span>
                <span className="flex items-center gap-1">
                  <Shield className="h-3 w-3" />
                  {insight.confidence}% confidence
                </span>
              </div>
              {insight.dataRange && (
                <span>
                  Data: {insight.dataRange.from.toLocaleDateString()} - {insight.dataRange.to.toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================
// INSIGHTS LIST
// ============================================

interface InsightsListProps {
  insights: ProcurementInsight[];
  maxItems?: number;
  compact?: boolean;
  showFilters?: boolean;
}

export function InsightsList({ 
  insights, 
  maxItems = 10, 
  compact = false,
  showFilters = false 
}: InsightsListProps) {
  const [filter, setFilter] = useState<string>('all');
  
  const filteredInsights = filter === 'all' 
    ? insights 
    : insights.filter(i => i.category === filter || i.type === filter);
  
  const displayInsights = filteredInsights.slice(0, maxItems);
  
  if (insights.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <Lightbulb className="h-12 w-12 mx-auto mb-3 text-gray-300" />
        <p className="font-medium">No insights available yet</p>
        <p className="text-sm mt-1">
          Upload procurement history to enable pattern analysis
        </p>
      </div>
    );
  }
  
  return (
    <div className="space-y-4">
      {/* Filters */}
      {showFilters && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-gray-500">Filter:</span>
          {['all', 'warning', 'pattern', 'supplier', 'channel', 'regime'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1 text-xs rounded-full capitalize transition-colors ${
                filter === f 
                  ? 'bg-gray-900 text-white' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      )}
      
      {/* Insights */}
      <div className={compact ? 'space-y-2' : 'space-y-4'}>
        {displayInsights.map(insight => (
          <InsightCard key={insight.id} insight={insight} compact={compact} />
        ))}
      </div>
      
      {filteredInsights.length > maxItems && (
        <p className="text-sm text-gray-500 text-center">
          Showing {maxItems} of {filteredInsights.length} insights
        </p>
      )}
    </div>
  );
}

// ============================================
// DASHBOARD SUMMARY CARD
// ============================================

interface InsightsSummaryProps {
  insights: ProcurementInsight[];
  dataQuality: {
    overall: number;
    transactionCount: number;
    dateSpan: number;
    issues: string[];
  };
}

export function InsightsSummary({ insights, dataQuality }: InsightsSummaryProps) {
  const warningCount = insights.filter(i => i.type === 'warning').length;
  const patternCount = insights.filter(i => i.type === 'pattern').length;
  const regimeCount = insights.filter(i => i.type === 'regime_behaviour').length;
  
  const topInsight = insights[0];
  
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-amber-500" />
            Procurement Intelligence
          </CardTitle>
          <Badge variant={dataQuality.overall >= 70 ? 'default' : 'secondary'}>
            {dataQuality.overall}% data quality
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-amber-600">{warningCount}</div>
            <div className="text-xs text-gray-500">Warnings</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{patternCount}</div>
            <div className="text-xs text-gray-500">Patterns</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">{regimeCount}</div>
            <div className="text-xs text-gray-500">Regime Insights</div>
          </div>
        </div>
        
        {/* Top insight preview */}
        {topInsight && (
          <div className="p-3 bg-gray-50 rounded-lg">
            <div className="flex items-start gap-2">
              {topInsight.type === 'warning' ? (
                <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5" />
              ) : (
                <Info className="h-4 w-4 text-blue-500 mt-0.5" />
              )}
              <div>
                <p className="text-sm font-medium">{topInsight.title}</p>
                <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                  {topInsight.observation}
                </p>
              </div>
            </div>
          </div>
        )}
        
        {/* Data info */}
        <div className="mt-4 pt-3 border-t flex items-center justify-between text-xs text-gray-500">
          <span>{dataQuality.transactionCount} transactions • {dataQuality.dateSpan} months of data</span>
          <a href="/intelligence" className="text-blue-600 hover:underline">
            View all insights
          </a>
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================
// HELPER COMPONENTS
// ============================================

function ClassificationBadge({ 
  classification, 
  small = false 
}: { 
  classification: BehaviourClassification; 
  small?: boolean;
}) {
  const config = {
    historically_effective: {
      label: 'Effective',
      className: 'bg-green-100 text-green-800',
    },
    historically_inefficient: {
      label: 'Inefficient',
      className: 'bg-red-100 text-red-800',
    },
    high_variance: {
      label: 'High Variance',
      className: 'bg-amber-100 text-amber-800',
    },
    conditionally_effective: {
      label: 'Conditional',
      className: 'bg-purple-100 text-purple-800',
    },
    insufficient_data: {
      label: 'Limited Data',
      className: 'bg-gray-100 text-gray-600',
    },
    neutral: {
      label: 'Neutral',
      className: 'bg-blue-100 text-blue-800',
    },
  };
  
  const { label, className } = config[classification] || config.neutral;
  
  return (
    <span className={`
      inline-flex items-center rounded-full font-medium
      ${className}
      ${small ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-0.5 text-xs'}
    `}>
      {label}
    </span>
  );
}

function getInsightStyle(insight: ProcurementInsight) {
  switch (insight.type) {
    case 'warning':
      return {
        icon: AlertTriangle,
        bgColor: 'bg-amber-50',
        borderColor: 'border-amber-300',
        textColor: 'text-amber-700',
      };
    case 'variance':
      return {
        icon: BarChart3,
        bgColor: 'bg-orange-50',
        borderColor: 'border-orange-300',
        textColor: 'text-orange-700',
      };
    case 'regime_behaviour':
      return {
        icon: Shuffle,
        bgColor: 'bg-purple-50',
        borderColor: 'border-purple-300',
        textColor: 'text-purple-700',
      };
    case 'pattern':
      return {
        icon: TrendingUp,
        bgColor: 'bg-blue-50',
        borderColor: 'border-blue-300',
        textColor: 'text-blue-700',
      };
    case 'comparison':
      return {
        icon: Users,
        bgColor: 'bg-green-50',
        borderColor: 'border-green-300',
        textColor: 'text-green-700',
      };
    default:
      return {
        icon: Info,
        bgColor: 'bg-gray-50',
        borderColor: 'border-gray-300',
        textColor: 'text-gray-700',
      };
  }
}

// ============================================
// CONTEXTUAL INSIGHT BANNER
// ============================================

interface ContextualInsightBannerProps {
  insight: ProcurementInsight;
  onDismiss?: () => void;
}

/**
 * Banner version for contextual display
 * Shows a single relevant insight in context
 */
export function ContextualInsightBanner({ insight, onDismiss }: ContextualInsightBannerProps) {
  const { icon: Icon, bgColor, borderColor, textColor } = getInsightStyle(insight);
  
  return (
    <div className={`p-3 ${bgColor} ${borderColor} border rounded-lg flex items-start gap-3`}>
      <Icon className={`h-5 w-5 ${textColor} shrink-0 mt-0.5`} />
      <div className="flex-1">
        <p className={`text-sm font-medium ${textColor}`}>
          Historical Pattern Observed
        </p>
        <p className="text-sm text-gray-700 mt-1">
          {insight.observation}
        </p>
        <p className="text-xs text-gray-500 mt-1 italic">
          {insight.historicalContext}
        </p>
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="text-gray-400 hover:text-gray-600"
        >
          ×
        </button>
      )}
    </div>
  );
}
