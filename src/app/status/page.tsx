'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { usePrices } from '@/hooks/usePrices';
import { REGIONS, CATEGORIES, CHANNELS } from '@/lib/constants';
import { 
  RefreshCw, 
  CheckCircle, 
  AlertTriangle, 
  XCircle,
  Clock,
  Database,
  Server,
  Activity,
  ArrowRight,
  Globe,
  CloudRain,
  DollarSign,
  TrendingUp,
  Info
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import Link from 'next/link';

interface DataSourceStatus {
  name: string;
  type: 'live' | 'manual' | 'mock';
  status: 'healthy' | 'degraded' | 'offline';
  lastFetch: string | null;
  rowsIngested: number;
  error: string | null;
  updateFrequency: string;
  isUsingFallback: boolean;
}

export default function StatusPage() {
  const { currentPrices, lastUpdated, isLoading, refresh } = usePrices();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [systemHealth, setSystemHealth] = useState<any>(null);
  const [ingestionLog, setIngestionLog] = useState<any[]>([]);

  // Fetch system health from API
  const fetchHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/ingest');
      if (res.ok) {
        const data = await res.json();
        setSystemHealth(data);
      }
    } catch (error) {
      console.error('Failed to fetch health:', error);
    }
  }, []);

  useEffect(() => {
    fetchHealth();
  }, [fetchHealth]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    
    // Trigger ingestion
    try {
      const res = await fetch('/api/ingest', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setSystemHealth(data);
      }
    } catch (error) {
      console.error('Refresh failed:', error);
    }
    
    await refresh();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  // Calculate coverage
  const getCoverage = () => {
    const expected = REGIONS.length * CATEGORIES.length * CHANNELS.length;
    const actual = currentPrices.length;
    return Math.round((actual / expected) * 100);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'degraded':
        return <AlertTriangle className="h-5 w-5 text-amber-500" />;
      case 'offline':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'healthy':
        return <Badge variant="success">Healthy</Badge>;
      case 'degraded':
        return <Badge variant="warning">Degraded</Badge>;
      case 'offline':
        return <Badge variant="destructive">Offline</Badge>;
      default:
        return <Badge variant="secondary">Unknown</Badge>;
    }
  };

  // Overall status
  const overallStatus = systemHealth?.systemStatus || 'offline';
  const isLive = systemHealth?.usingLiveData || false;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Live/Demo Banner */}
      <div className={`${isLive ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'} border-b px-4 py-2`}>
        <div className="max-w-4xl mx-auto flex items-center gap-2 text-sm">
          {isLive ? (
            <>
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="text-green-800"><strong>Live Data Active</strong> - Real market data is being fetched automatically.</span>
            </>
          ) : (
            <>
              <Info className="h-4 w-4 text-amber-600" />
              <span className="text-amber-800"><strong>Demo Mode</strong> - Using simulated data. Configure API keys to enable live feeds.</span>
            </>
          )}
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <Activity className="h-8 w-8" />
              Data Status
            </h1>
            <p className="text-gray-600 mt-1">
              Live feed health and ingestion monitoring
            </p>
          </div>
          <Button onClick={handleRefresh} variant="outline" disabled={isRefreshing}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Force Refresh
          </Button>
        </div>

        {/* Overall Status Banner */}
        <Card className={`
          ${overallStatus === 'healthy' ? 'bg-green-50 border-green-200' : ''}
          ${overallStatus === 'degraded' ? 'bg-amber-50 border-amber-200' : ''}
          ${overallStatus === 'offline' ? 'bg-red-50 border-red-200' : ''}
        `}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                {getStatusIcon(overallStatus)}
                <div>
                  <p className="font-semibold text-lg">
                    System: {overallStatus.charAt(0).toUpperCase() + overallStatus.slice(1)}
                  </p>
                  <p className="text-sm text-gray-600">
                    {isLive 
                      ? 'Live data feeds are operational'
                      : 'Using fallback/demo data - configure live feeds'}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">Last Ingestion</p>
                <p className="font-medium">
                  {systemHealth?.timestamp 
                    ? formatDistanceToNow(new Date(systemHealth.timestamp), { addSuffix: true })
                    : 'Never'
                  }
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <Database className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Price Points</p>
                  <p className="text-2xl font-bold">{currentPrices.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <Server className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Live Sources</p>
                  <p className="text-2xl font-bold">
                    {systemHealth?.sources?.filter((s: any) => s.success).length || 0}
                    <span className="text-sm text-gray-400">/{systemHealth?.sources?.length || 3}</span>
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Coverage</p>
                  <p className="text-2xl font-bold">{getCoverage()}%</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Auto Refresh</p>
                  <p className="text-2xl font-bold">60s</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Data Sources Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Live Data Sources</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Source</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last Fetch</TableHead>
                  <TableHead className="text-right">Rows</TableHead>
                  <TableHead>Update Frequency</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* MLA Market Data */}
                <TableRow>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-blue-500" />
                      MLA Market Data
                    </div>
                  </TableCell>
                  <TableCell><Badge variant="outline">Live</Badge></TableCell>
                  <TableCell>
                    {systemHealth?.sources?.find((s: any) => s.name === 'MLAAdapter')?.success
                      ? <Badge variant="success">Healthy</Badge>
                      : <Badge variant="warning">Using Fallback</Badge>
                    }
                  </TableCell>
                  <TableCell>
                    {systemHealth?.timestamp 
                      ? formatDistanceToNow(new Date(systemHealth.timestamp), { addSuffix: true })
                      : 'Never'
                    }
                  </TableCell>
                  <TableCell className="text-right">
                    {systemHealth?.sources?.find((s: any) => s.name === 'MLAAdapter')?.rowsIngested || 0}
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">Every 4 hours</TableCell>
                </TableRow>

                {/* FX Data */}
                <TableRow>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-green-500" />
                      AUD/USD Exchange
                    </div>
                  </TableCell>
                  <TableCell><Badge variant="outline">Live</Badge></TableCell>
                  <TableCell>
                    {systemHealth?.dataHealth?.fx
                      ? <Badge variant="success">Healthy</Badge>
                      : <Badge variant="warning">Using Fallback</Badge>
                    }
                  </TableCell>
                  <TableCell>
                    {systemHealth?.dataHealth?.fx?.timestamp
                      ? formatDistanceToNow(new Date(systemHealth.dataHealth.fx.timestamp), { addSuffix: true })
                      : 'Never'
                    }
                  </TableCell>
                  <TableCell className="text-right">
                    {systemHealth?.dataHealth?.fx ? '1' : '0'}
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">Every hour</TableCell>
                </TableRow>

                {/* Weather */}
                <TableRow>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <CloudRain className="h-4 w-4 text-cyan-500" />
                      Weather/Rainfall
                    </div>
                  </TableCell>
                  <TableCell><Badge variant="outline">Live</Badge></TableCell>
                  <TableCell>
                    {(systemHealth?.dataHealth?.weatherRegions || 0) > 0
                      ? <Badge variant="success">Healthy</Badge>
                      : <Badge variant="warning">Using Fallback</Badge>
                    }
                  </TableCell>
                  <TableCell>
                    {systemHealth?.timestamp 
                      ? formatDistanceToNow(new Date(systemHealth.timestamp), { addSuffix: true })
                      : 'Never'
                    }
                  </TableCell>
                  <TableCell className="text-right">
                    {systemHealth?.dataHealth?.weatherRegions || 0}
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">Every 6 hours</TableCell>
                </TableRow>

                {/* Manual Uploads */}
                <TableRow>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <Database className="h-4 w-4 text-purple-500" />
                      Manual Uploads
                    </div>
                  </TableCell>
                  <TableCell><Badge variant="outline">Manual</Badge></TableCell>
                  <TableCell><Badge variant="success">Healthy</Badge></TableCell>
                  <TableCell className="text-gray-500">-</TableCell>
                  <TableCell className="text-right">0</TableCell>
                  <TableCell className="text-sm text-gray-500">On upload</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* FX Data Detail */}
        {systemHealth?.dataHealth?.fx && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-green-600" />
                Live FX Data
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-gray-500">AUD/USD Rate</p>
                  <p className="text-2xl font-bold">{systemHealth.dataHealth.fx.rate?.toFixed(4)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Source</p>
                  <p className="font-medium">{systemHealth.dataHealth.fx.source}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Updated</p>
                  <p className="font-medium">
                    {formatDistanceToNow(new Date(systemHealth.dataHealth.fx.timestamp), { addSuffix: true })}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Configuration Guide */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <Globe className="h-6 w-6 text-blue-600 mt-0.5" />
              <div>
                <p className="font-semibold text-blue-900">Enable Live Data Feeds</p>
                <p className="text-sm text-blue-800 mt-1">
                  To enable live market data, add these environment variables in Vercel:
                </p>
                <div className="mt-3 bg-white rounded p-3 text-sm font-mono">
                  <p><span className="text-blue-600">MLA_API_KEY</span>=your_mla_api_key</p>
                  <p className="text-gray-500"># Get from: https://www.mla.com.au/statistics-data/</p>
                  <p className="mt-2"><span className="text-blue-600">FX_API_KEY</span>=your_fx_api_key (optional)</p>
                  <p className="text-gray-500"># Free tier at: https://www.alphavantage.co/</p>
                </div>
                <p className="text-sm text-blue-800 mt-3">
                  Without API keys, the app uses public data and free APIs where available.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Ingestion Schedule */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Automatic Ingestion Schedule</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded">
                <span>MLA Market Indicators</span>
                <span className="text-gray-500">Every 4 hours (aligned with market close)</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded">
                <span>FX Rate (AUD/USD)</span>
                <span className="text-gray-500">Every hour</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded">
                <span>Weather/Rainfall</span>
                <span className="text-gray-500">Every 6 hours</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded">
                <span>Dashboard Auto-refresh</span>
                <span className="text-gray-500">Every 60 seconds (no page reload)</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Navigation */}
        <div className="flex justify-between items-center text-sm">
          <Link href="/" className="text-blue-600 hover:underline flex items-center gap-1">
            Back to Dashboard
          </Link>
          <Link href="/grids" className="text-blue-600 hover:underline flex items-center gap-1">
            Upload Data <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
