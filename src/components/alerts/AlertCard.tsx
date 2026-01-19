'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert } from '@/lib/types';
import { getSeverityColor, formatRelativeTime, cn } from '@/lib/utils';
import { 
  AlertTriangle,
  Info,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Zap,
  Clock,
  Lightbulb,
  Check,
  MapPin,
  Tag
} from 'lucide-react';

interface AlertCardProps {
  alert: Alert;
  onAcknowledge?: (id: string) => void;
}

function AlertIcon({ type, severity }: { type: string; severity: string }) {
  const iconClass = cn(
    "h-5 w-5",
    severity === 'critical' && "text-red-600",
    severity === 'warning' && "text-yellow-600",
    severity === 'info' && "text-blue-600"
  );
  
  switch (type) {
    case 'divergence':
      return <TrendingUp className={iconClass} />;
    case 'sudden_move':
      return <Zap className={iconClass} />;
    case 'regime_shift':
      return <TrendingDown className={iconClass} />;
    case 'data_stale':
      return <Clock className={iconClass} />;
    case 'opportunity':
      return <Lightbulb className={iconClass} />;
    default:
      return severity === 'critical' 
        ? <AlertCircle className={iconClass} />
        : severity === 'warning'
        ? <AlertTriangle className={iconClass} />
        : <Info className={iconClass} />;
  }
}

export function AlertCard({ alert, onAcknowledge }: AlertCardProps) {
  return (
    <Card className={cn(
      "transition-all",
      alert.acknowledged && "opacity-60"
    )}>
      <CardContent className="p-4">
        <div className="flex items-start space-x-4">
          {/* Icon */}
          <div className={cn(
            "flex h-10 w-10 items-center justify-center rounded-full flex-shrink-0",
            alert.severity === 'critical' && "bg-red-100",
            alert.severity === 'warning' && "bg-yellow-100",
            alert.severity === 'info' && "bg-blue-100"
          )}>
            <AlertIcon type={alert.type} severity={alert.severity} />
          </div>
          
          {/* Content */}
          <div className="flex-1 min-w-0">
            {/* Header */}
            <div className="flex items-start justify-between">
              <div>
                <h4 className="font-semibold text-sm">
                  {alert.title}
                </h4>
                <div className="flex items-center space-x-2 mt-1">
                  <Badge 
                    variant={
                      alert.severity === 'critical' ? 'destructive' :
                      alert.severity === 'warning' ? 'warning' :
                      'info'
                    }
                    className="text-xs"
                  >
                    {alert.severity}
                  </Badge>
                  <Badge variant="outline" className="text-xs capitalize">
                    {alert.type.replace('_', ' ')}
                  </Badge>
                </div>
              </div>
              <span className="text-xs text-muted-foreground flex-shrink-0">
                {formatRelativeTime(alert.createdAt)}
              </span>
            </div>
            
            {/* Description */}
            <p className="text-sm text-muted-foreground mt-2">
              {alert.description}
            </p>
            
            {/* Tags */}
            {(alert.region || alert.category || alert.channel) && (
              <div className="flex items-center space-x-2 mt-2">
                {alert.region && (
                  <span className="inline-flex items-center text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3 mr-1" />
                    {alert.region}
                  </span>
                )}
                {alert.category && (
                  <span className="inline-flex items-center text-xs text-muted-foreground">
                    <Tag className="h-3 w-3 mr-1" />
                    {alert.category}
                  </span>
                )}
                {alert.channel && (
                  <span className="inline-flex items-center text-xs text-muted-foreground capitalize">
                    {alert.channel}
                  </span>
                )}
              </div>
            )}
            
            {/* Suggested Action */}
            <div className="mt-3 p-3 bg-muted/50 rounded-lg">
              <p className="text-xs font-medium text-muted-foreground mb-1">
                Suggested Action:
              </p>
              <p className="text-sm">
                {alert.suggestedAction}
              </p>
            </div>
            
            {/* Actions */}
            {!alert.acknowledged && onAcknowledge && (
              <div className="mt-3 flex justify-end">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => onAcknowledge(alert.id)}
                >
                  <Check className="h-3 w-3 mr-1" />
                  Acknowledge
                </Button>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
