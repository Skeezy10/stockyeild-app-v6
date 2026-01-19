// ============================================
// AUDIT LOG SYSTEM - FIX 7
// Tracks all significant events for transparency
// ============================================

import { AuditEvent, AuditEventType } from './types';
import { generateId } from './utils';

// In-memory audit log (in production, would persist to Supabase)
let auditLog: AuditEvent[] = [];
const MAX_LOG_SIZE = 500;

/**
 * Log an audit event
 */
export function logAuditEvent(
  type: AuditEventType,
  description: string,
  details?: Record<string, unknown>,
  userId?: string
): AuditEvent {
  const event: AuditEvent = {
    id: generateId(),
    timestamp: new Date(),
    type,
    description,
    details,
    userId,
  };
  
  auditLog.unshift(event); // Add to front
  
  // Trim log if too large
  if (auditLog.length > MAX_LOG_SIZE) {
    auditLog = auditLog.slice(0, MAX_LOG_SIZE);
  }
  
  // Also log to console in development
  if (process.env.NODE_ENV === 'development') {
    console.log(`[AUDIT] ${type}: ${description}`, details);
  }
  
  return event;
}

/**
 * Get recent audit events
 */
export function getAuditLog(
  limit: number = 50,
  filter?: { type?: AuditEventType; since?: Date }
): AuditEvent[] {
  let filtered = auditLog;
  
  if (filter?.type) {
    const filterType = filter.type;
    filtered = filtered.filter(e => e.type === filterType);
  }
  
  if (filter?.since) {
    const sinceDate = filter.since;
    filtered = filtered.filter(e => e.timestamp >= sinceDate);
  }
  
  return filtered.slice(0, limit);
}

/**
 * Clear audit log (admin only)
 */
export function clearAuditLog(): void {
  auditLog = [];
}

/**
 * Convenience functions for common events
 */
export const audit = {
  gridChange: (gridName: string, region: string, category: string, rowCount: number) => {
    logAuditEvent('grid_change', `Grid "${gridName}" updated for ${category} in ${region}`, {
      gridName,
      region,
      category,
      rowCount,
    });
  },
  
  alertTriggered: (alertType: string, title: string, severity: string) => {
    logAuditEvent('alert_triggered', `Alert: ${title}`, {
      alertType,
      severity,
    });
  },
  
  alertAcknowledged: (alertId: string, title: string) => {
    logAuditEvent('alert_acknowledged', `Alert acknowledged: ${title}`, {
      alertId,
    });
  },
  
  dataIngestion: (source: string, rowCount: number, success: boolean) => {
    logAuditEvent('data_ingestion', 
      success 
        ? `Ingested ${rowCount} rows from ${source}`
        : `Ingestion failed for ${source}`,
      { source, rowCount, success }
    );
  },
  
  dataFailure: (source: string, error: string) => {
    logAuditEvent('data_failure', `Data source failed: ${source}`, {
      source,
      error,
    });
  },
  
  regimeShift: (from: string, to: string, confidence: number) => {
    logAuditEvent('regime_shift', `Regime changed: ${from} -> ${to}`, {
      from,
      to,
      confidence,
    });
  },
  
  moveChange: (region: string, category: string, from: string, to: string) => {
    logAuditEvent('move_change', `Suggested move changed for ${category} in ${region}: ${from} -> ${to}`, {
      region,
      category,
      from,
      to,
    });
  },
  
  emailSent: (type: string, recipients: number) => {
    logAuditEvent('email_sent', `${type} email sent to ${recipients} recipients`, {
      type,
      recipients,
    });
  },
};

/**
 * Get event type display properties
 */
export function getEventTypeDisplay(type: AuditEventType): {
  label: string;
  color: string;
  bgColor: string;
} {
  switch (type) {
    case 'grid_change':
      return { label: 'Grid Change', color: 'text-purple-700', bgColor: 'bg-purple-50' };
    case 'alert_triggered':
      return { label: 'Alert', color: 'text-amber-700', bgColor: 'bg-amber-50' };
    case 'alert_acknowledged':
      return { label: 'Acknowledged', color: 'text-blue-700', bgColor: 'bg-blue-50' };
    case 'data_ingestion':
      return { label: 'Ingestion', color: 'text-green-700', bgColor: 'bg-green-50' };
    case 'data_failure':
      return { label: 'Failure', color: 'text-red-700', bgColor: 'bg-red-50' };
    case 'regime_shift':
      return { label: 'Regime', color: 'text-indigo-700', bgColor: 'bg-indigo-50' };
    case 'move_change':
      return { label: 'Move', color: 'text-orange-700', bgColor: 'bg-orange-50' };
    case 'email_sent':
      return { label: 'Email', color: 'text-cyan-700', bgColor: 'bg-cyan-50' };
    default:
      return { label: type, color: 'text-gray-700', bgColor: 'bg-gray-50' };
  }
}
