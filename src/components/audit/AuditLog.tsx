'use client';

import { useState, useEffect } from 'react';
import { AuditEvent, AuditEventType } from '@/lib/types';
import { getAuditLog, getEventTypeDisplay } from '@/lib/audit';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  ClipboardList, 
  Filter,
  RefreshCw,
  Clock
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';

interface AuditLogPanelProps {
  limit?: number;
  showFilter?: boolean;
}

/**
 * Audit Log Panel - FIX 7
 * Shows all significant system events for transparency and trust
 */
export function AuditLogPanel({ limit = 20, showFilter = true }: AuditLogPanelProps) {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [filter, setFilter] = useState<AuditEventType | 'all'>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  // Load events
  const loadEvents = () => {
    setIsRefreshing(true);
    const filterType = filter === 'all' ? undefined : filter;
    const loaded = getAuditLog(limit, { type: filterType });
    setEvents(loaded);
    setTimeout(() => setIsRefreshing(false), 300);
  };
  
  useEffect(() => {
    loadEvents();
    // Refresh every 30 seconds
    const interval = setInterval(loadEvents, 30000);
    return () => clearInterval(interval);
  }, [filter, limit]);
  
  const filterOptions: (AuditEventType | 'all')[] = [
    'all',
    'grid_change',
    'alert_triggered',
    'data_ingestion',
    'data_failure',
    'regime_shift',
    'move_change',
  ];
  
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <ClipboardList className="h-5 w-5" />
            Audit Log
          </CardTitle>
          <button
            onClick={loadEvents}
            disabled={isRefreshing}
            className="p-1.5 hover:bg-gray-100 rounded"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Filter */}
        {showFilter && (
          <div className="mb-4 flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-400" />
            <div className="flex flex-wrap gap-1">
              {filterOptions.map(opt => {
                const display = opt === 'all' 
                  ? { label: 'All', color: 'text-gray-600', bgColor: 'bg-gray-100' }
                  : getEventTypeDisplay(opt);
                return (
                  <button
                    key={opt}
                    onClick={() => setFilter(opt)}
                    className={`
                      px-2 py-1 text-xs rounded font-medium transition-colors
                      ${filter === opt 
                        ? `${display.bgColor} ${display.color}` 
                        : 'bg-white text-gray-500 hover:bg-gray-100'}
                    `}
                  >
                    {display.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        
        {/* Events list */}
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {events.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-4">
              No events recorded yet
            </p>
          ) : (
            events.map(event => {
              const typeDisplay = getEventTypeDisplay(event.type);
              return (
                <div 
                  key={event.id}
                  className="flex items-start gap-3 p-2 hover:bg-gray-50 rounded"
                >
                  {/* Type badge */}
                  <Badge className={`${typeDisplay.bgColor} ${typeDisplay.color} shrink-0`}>
                    {typeDisplay.label}
                  </Badge>
                  
                  {/* Description */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800 truncate">
                      {event.description}
                    </p>
                    <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                      <Clock className="h-3 w-3" />
                      {formatDistanceToNow(event.timestamp, { addSuffix: true })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
        
        {/* Footer */}
        {events.length > 0 && (
          <p className="text-xs text-gray-400 text-center mt-3 pt-3 border-t">
            Showing {events.length} most recent events
          </p>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Compact audit log for sidebar/footer
 */
export function AuditLogCompact({ limit = 5 }: { limit?: number }) {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  
  useEffect(() => {
    const loaded = getAuditLog(limit);
    setEvents(loaded);
    
    const interval = setInterval(() => {
      setEvents(getAuditLog(limit));
    }, 30000);
    
    return () => clearInterval(interval);
  }, [limit]);
  
  if (events.length === 0) return null;
  
  return (
    <div className="space-y-1">
      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
        Recent Activity
      </div>
      {events.map(event => {
        const typeDisplay = getEventTypeDisplay(event.type);
        return (
          <div key={event.id} className="flex items-center gap-2 text-xs">
            <div className={`w-2 h-2 rounded-full ${typeDisplay.bgColor}`} />
            <span className="text-gray-600 truncate flex-1">{event.description}</span>
            <span className="text-gray-400 shrink-0">
              {formatDistanceToNow(event.timestamp, { addSuffix: false })}
            </span>
          </div>
        );
      })}
    </div>
  );
}
