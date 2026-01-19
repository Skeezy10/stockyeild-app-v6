'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  loadProcurementHistory,
  assessDataQuality,
} from '@/lib/procurement-store';
import { 
  runFullAnalysis,
} from '@/lib/procurement-agent';
import { ProcurementInsight, SupplierPerformance, ChannelEffectiveness } from '@/lib/procurement-history';
import { InsightCard } from '@/components/intelligence/InsightCards';
import {
  Lightbulb,
  Users,
  Shuffle,
  TrendingUp,
  AlertTriangle,
  Info,
  RefreshCw,
  Database,
  ArrowRight,
  Clock,
  Shield,
  BarChart3,
  History
} from 'lucide-react';
import Link from 'next/link';

export default function IntelligencePage() {
  const [insights, setInsights] = useState<ProcurementInsight[]>([]);
  const [supplierPerf, setSupplierPerf] = useState<SupplierPerformance[]>([]);
  const [channelEff, setChannelEff] = useState<ChannelEffectiveness[]>([]);
  const [dataQuality, setDataQuality] = useState<ReturnType<typeof assessDataQuality> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'suppliers' | 'channels' | 'regimes'>('all');
  
  // Run analysis on load
  useEffect(() => {
    loadProcurementHistory();
    
    setIsLoading(true);
    const result = runFullAnalysis();
    
    setInsights(result.insights);
    setSupplierPerf(result.supplierPerformance);
    setChannelEff(result.channelEffectiveness);
    setDataQuality(result.dataQuality);
    setIsLoading(false);
  }, []);
  
  // Refresh analysis
  const handleRefresh = () => {
    setIsLoading(true);
    const result = runFullAnalysis();
    setInsights(result.insights);
    setSupplierPerf(result.supplierPerformance);
    setChannelEff(result.channelEffectiveness);
    setDataQuality(result.dataQuality);
    setIsLoading(false);
  };
  
  // Filter insights by tab
  const filteredInsights = activeTab === 'all' 
    ? insights
    : activeTab === 'suppliers'
    ? insights.filter(i => i.category === 'supplier' || i.relevantTo?.supplier)
    : activeTab === 'channels'
    ? insights.filter(i => i.category === 'channel' || i.relevantTo?.channel)
    : insights.filter(i => i.type === 'regime_behaviour' || i.category === 'regime');
  
  // Stats
  const warningCount = insights.filter(i => i.type === 'warning').length;
  const effectiveCount = insights.filter(i => i.classification === 'historically_effective').length;
  const inefficientCount = insights.filter(i => i.classification === 'historically_inefficient').length;
  const varianceCount = insights.filter(i => i.classification === 'high_variance').length;
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                <Lightbulb className="h-7 w-7 text-amber-500" />
                Procurement Intelligence
              </h1>
              <p className="text-gray-600 mt-1">
                AI-generated insights from your historical procurement data
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/history"
                className="inline-flex items-center gap-2 px-4 py-2 border rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Database className="h-4 w-4" />
                Manage Data
              </Link>
              <button
                onClick={handleRefresh}
                disabled={isLoading}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh Analysis
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Data Quality Banner */}
        {dataQuality && dataQuality.transactionCount < 50 && (
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="pt-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
                <div>
                  <p className="font-medium text-amber-800">Limited Data Available</p>
                  <p className="text-sm text-amber-700 mt-1">
                    {dataQuality.transactionCount} transactions over {dataQuality.dateSpan} months. 
                    Upload more historical data to improve insight confidence and uncover more patterns.
                  </p>
                  <Link 
                    href="/history" 
                    className="inline-flex items-center gap-1 text-sm text-amber-800 hover:underline mt-2"
                  >
                    Upload procurement history <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
        
        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="text-center">
                <div className="text-3xl font-bold text-gray-900">{insights.length}</div>
                <div className="text-sm text-gray-500">Total Insights</div>
              </div>
            </CardContent>
          </Card>
          
          <Card className={warningCount > 0 ? 'border-amber-200' : ''}>
            <CardContent className="pt-4">
              <div className="text-center">
                <div className="text-3xl font-bold text-amber-600">{warningCount}</div>
                <div className="text-sm text-gray-500">Warnings</div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="text-center">
                <div className="text-3xl font-bold text-green-600">{effectiveCount}</div>
                <div className="text-sm text-gray-500">Effective Patterns</div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="text-center">
                <div className="text-3xl font-bold text-red-600">{inefficientCount}</div>
                <div className="text-sm text-gray-500">Inefficient Patterns</div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="text-center">
                <div className="text-3xl font-bold text-orange-600">{varianceCount}</div>
                <div className="text-sm text-gray-500">High Variance</div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Important Notice */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-4">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-blue-600 mt-0.5" />
              <div className="text-sm text-blue-800">
                <p className="font-medium">About These Insights</p>
                <p className="mt-1">
                  These observations are based on historical patterns in your procurement data. 
                  They describe what has happened in the past, not predictions or recommendations. 
                  Past patterns may not repeat in future market conditions.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Tabs */}
        <div className="flex items-center gap-2 border-b">
          {[
            { id: 'all' as const, label: 'All Insights', count: insights.length },
            { id: 'suppliers' as const, label: 'Suppliers', icon: Users },
            { id: 'channels' as const, label: 'Channels', icon: Shuffle },
            { id: 'regimes' as const, label: 'Regimes', icon: TrendingUp },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
                activeTab === tab.id 
                  ? 'border-blue-600 text-blue-600' 
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.icon && <tab.icon className="h-4 w-4" />}
              {tab.label}
              {tab.count !== undefined && (
                <Badge variant="secondary" className="text-xs">{tab.count}</Badge>
              )}
            </button>
          ))}
        </div>
        
        {/* Insights List */}
        {isLoading ? (
          <div className="py-12 text-center">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto text-gray-400 mb-3" />
            <p className="text-gray-500">Analysing procurement history...</p>
          </div>
        ) : filteredInsights.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Lightbulb className="h-12 w-12 mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500 font-medium">No insights in this category</p>
              <p className="text-sm text-gray-400 mt-1">
                {activeTab === 'all' 
                  ? 'Upload procurement history to generate insights'
                  : 'Try viewing all insights or uploading more data'
                }
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredInsights.map(insight => (
              <InsightCard key={insight.id} insight={insight} />
            ))}
          </div>
        )}
        
        {/* Supplier Performance Table */}
        {activeTab === 'suppliers' && supplierPerf.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-5 w-5" />
                Supplier Performance Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 font-medium">Supplier</th>
                      <th className="text-right py-2 font-medium">Transactions</th>
                      <th className="text-right py-2 font-medium">Avg vs Market</th>
                      <th className="text-right py-2 font-medium">Price Variance</th>
                      <th className="text-right py-2 font-medium">On-Time %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {supplierPerf.slice(0, 10).map(supplier => (
                      <tr key={supplier.supplierId} className="border-b last:border-0">
                        <td className="py-2">
                          <div>
                            <p className="font-medium">{supplier.supplierName}</p>
                            <p className="text-xs text-gray-500">{supplier.supplierType}</p>
                          </div>
                        </td>
                        <td className="text-right py-2">{supplier.transactionCount}</td>
                        <td className={`text-right py-2 ${
                          supplier.priceVsMarket < -2 ? 'text-green-600' :
                          supplier.priceVsMarket > 2 ? 'text-red-600' :
                          'text-gray-600'
                        }`}>
                          {supplier.priceVsMarket >= 0 ? '+' : ''}{supplier.priceVsMarket.toFixed(1)}%
                        </td>
                        <td className="text-right py-2">
                          {((supplier.priceStdDev / supplier.avgPrice) * 100).toFixed(1)}%
                        </td>
                        <td className="text-right py-2">
                          {supplier.deliveryReliability?.toFixed(0) || '—'}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
        
        {/* Channel Effectiveness Table */}
        {activeTab === 'channels' && channelEff.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Shuffle className="h-5 w-5" />
                Channel Effectiveness Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 font-medium">Channel</th>
                      <th className="text-right py-2 font-medium">Transactions</th>
                      <th className="text-right py-2 font-medium">Volume Share</th>
                      <th className="text-right py-2 font-medium">Avg vs Market</th>
                      <th className="text-left py-2 font-medium">Effective In</th>
                    </tr>
                  </thead>
                  <tbody>
                    {channelEff.map(channel => (
                      <tr key={channel.channel} className="border-b last:border-0">
                        <td className="py-2 capitalize font-medium">{channel.channel}</td>
                        <td className="text-right py-2">{channel.transactionCount}</td>
                        <td className="text-right py-2">{channel.volumeShare?.toFixed(0)}%</td>
                        <td className={`text-right py-2 ${
                          channel.avgPriceVsMarket < -2 ? 'text-green-600' :
                          channel.avgPriceVsMarket > 2 ? 'text-red-600' :
                          'text-gray-600'
                        }`}>
                          {channel.avgPriceVsMarket >= 0 ? '+' : ''}{channel.avgPriceVsMarket.toFixed(1)}%
                        </td>
                        <td className="py-2">
                          {channel.effectiveInRegimes.length > 0 
                            ? channel.effectiveInRegimes.map(r => r.replace('_', ' ')).join(', ')
                            : '—'
                          }
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
        
        {/* Data Info */}
        <Card className="bg-gray-50">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between text-sm text-gray-500">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1">
                  <Database className="h-4 w-4" />
                  {dataQuality?.transactionCount || 0} transactions
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {dataQuality?.dateSpan || 0} months of data
                </span>
                <span className="flex items-center gap-1">
                  <Shield className="h-4 w-4" />
                  {dataQuality?.overall || 0}% data quality
                </span>
              </div>
              <span className="text-xs">
                Analysis based on historical patterns • Not predictive
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
