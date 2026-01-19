'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert } from '@/lib/types';
import { getSeverityColor, formatRelativeTime, cn } from '@/lib/utils';
import { 
  Bell,
  AlertTriangle,
  Info,
  AlertCircle,
  ArrowRight,
  CheckCircle
} from 'lucide-react';

interface TopAlertsProps {
  alerts: Alert[];
  maxAlerts?: number;
}

function AlertIcon({ severity }: { severity: string }) {
  switch (severity) {
    case 'critical':
      return <AlertCircle className="h-4 w-4 text-red-600" />;
    case 'warning':
      return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
    default:
      return <Info className="h-4 w-4 text-blue-600" />;
  }
}

export function TopAlerts({ alerts, maxAlerts = 3 }: TopAlertsProps) {
  const displayAlerts = alerts
    .filter(a => !a.acknowledged)
    .slice(0, maxAlerts);
  
  const hasMoreAlerts = alerts.filter(a => !a.acknowledged).length > maxAlerts;
  
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center space-x-2">
            <Bell className="h-4 w-4" />
            <span>Active Alerts</span>
          </CardTitle>
          {alerts.length > 0 && (
            <Badge variant="secondary">
              {alerts.filter(a => !a.acknowledged).length}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {displayAlerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <CheckCircle className="h-8 w-8 text-green-500 mb-2" />
            <p className="text-sm text-muted-foreground">
              No active alerts
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Markets operating normally
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayAlerts.map((alert) => (
              <div 
                key={alert.id}
                className={cn(
                  "flex items-start space-x-3 p-3 rounded-lg border",
                  getSeverityColor(alert.severity)
                )}
              >
                <AlertIcon severity={alert.severity} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {alert.title}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                    {alert.description}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatRelativeTime(alert.createdAt)}
                  </p>
                </div>
              </div>
            ))}
            
            {hasMoreAlerts && (
              <Link href="/alerts" className="block">
                <Button variant="ghost" className="w-full" size="sm">
                  View all alerts
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
