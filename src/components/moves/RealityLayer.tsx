'use client';

import { useState, useCallback, useEffect } from 'react';
import { CoverageState, UrgencyLevel } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Settings, Save, Info } from 'lucide-react';

interface RealityLayerProps {
  onCoverageChange: (coverage: CoverageState) => void;
  initialCoverage?: CoverageState;
}

/**
 * Reality Layer Panel - FIX 2
 * Simple operational constraints that modify recommendations
 * NOT an ERP - just enough to capture real buying behavior
 */
export function RealityLayerPanel({ onCoverageChange, initialCoverage }: RealityLayerProps) {
  const [coverage, setCoverage] = useState<CoverageState>(initialCoverage || {
    weeklyKillTarget: 1000,
    currentCoverage: 65,
    urgency: 'comfortable',
    executionNotes: '',
    lastUpdated: new Date(),
  });
  
  const [hasChanges, setHasChanges] = useState(false);
  
  // Load from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('realityLayer');
    if (saved) {
      const parsed = JSON.parse(saved);
      setCoverage({
        ...parsed,
        lastUpdated: new Date(parsed.lastUpdated),
      });
    }
  }, []);
  
  // Update handler
  const updateCoverage = useCallback((updates: Partial<CoverageState>) => {
    setCoverage(prev => {
      const updated = { ...prev, ...updates, lastUpdated: new Date() };
      return updated;
    });
    setHasChanges(true);
  }, []);
  
  // Save handler
  const handleSave = useCallback(() => {
    localStorage.setItem('realityLayer', JSON.stringify(coverage));
    onCoverageChange(coverage);
    setHasChanges(false);
  }, [coverage, onCoverageChange]);
  
  // Urgency button styles
  const getUrgencyStyle = (level: UrgencyLevel) => {
    const isSelected = coverage.urgency === level;
    
    switch (level) {
      case 'comfortable':
        return isSelected 
          ? 'bg-green-100 border-green-500 text-green-800' 
          : 'bg-white border-gray-200 text-gray-600 hover:border-green-300';
      case 'tight':
        return isSelected 
          ? 'bg-amber-100 border-amber-500 text-amber-800' 
          : 'bg-white border-gray-200 text-gray-600 hover:border-amber-300';
      case 'critical':
        return isSelected 
          ? 'bg-red-100 border-red-500 text-red-800' 
          : 'bg-white border-gray-200 text-gray-600 hover:border-red-300';
    }
  };
  
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Reality Layer
          </CardTitle>
          {hasChanges && (
            <button
              onClick={handleSave}
              className="flex items-center gap-1 px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
            >
              <Save className="h-4 w-4" />
              Save
            </button>
          )}
        </div>
        <p className="text-sm text-gray-500">
          Your operational constraints modify recommendations
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Weekly Kill Target */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label className="text-sm">Weekly Kill Target</Label>
            <div className="flex items-center gap-2 mt-1">
              <Input
                type="number"
                value={coverage.weeklyKillTarget}
                onChange={(e) => updateCoverage({ weeklyKillTarget: parseInt(e.target.value) || 0 })}
                className="w-24"
              />
              <span className="text-sm text-gray-500">head</span>
            </div>
          </div>
          
          {/* Current Coverage */}
          <div>
            <Label className="text-sm">Current Coverage</Label>
            <div className="flex items-center gap-2 mt-1">
              <Input
                type="number"
                value={coverage.currentCoverage}
                onChange={(e) => updateCoverage({ currentCoverage: parseInt(e.target.value) || 0 })}
                className="w-20"
                min="0"
                max="100"
              />
              <span className="text-sm text-gray-500">%</span>
            </div>
            {/* Coverage bar */}
            <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all ${
                  coverage.currentCoverage < 50 ? 'bg-red-500' :
                  coverage.currentCoverage < 80 ? 'bg-amber-500' :
                  'bg-green-500'
                }`}
                style={{ width: `${Math.min(100, coverage.currentCoverage)}%` }}
              />
            </div>
          </div>
        </div>
        
        {/* Urgency Level */}
        <div>
          <Label className="text-sm">Urgency Level</Label>
          <div className="flex gap-2 mt-2">
            {(['comfortable', 'tight', 'critical'] as UrgencyLevel[]).map(level => (
              <button
                key={level}
                onClick={() => updateCoverage({ urgency: level })}
                className={`
                  flex-1 py-2 px-3 rounded border-2 text-sm font-medium capitalize transition-colors
                  ${getUrgencyStyle(level)}
                `}
              >
                {level}
              </button>
            ))}
          </div>
          {/* Urgency explanation */}
          <div className="mt-2 text-xs text-gray-500">
            {coverage.urgency === 'comfortable' && (
              <span>Normal operations. Market signals apply as-is.</span>
            )}
            {coverage.urgency === 'tight' && (
              <span>Supply is tighter than ideal. May need to be more competitive.</span>
            )}
            {coverage.urgency === 'critical' && (
              <span className="text-red-600 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                Need to secure supply urgently. Recommendations adjusted aggressively.
              </span>
            )}
          </div>
        </div>
        
        {/* Execution Notes */}
        <div>
          <Label className="text-sm">Execution Notes (Optional)</Label>
          <textarea
            value={coverage.executionNotes || ''}
            onChange={(e) => updateCoverage({ executionNotes: e.target.value })}
            placeholder="e.g., Relationship cattle from Johnson's, Spec risk on QLD, Limited direct capacity..."
            className="w-full mt-1 p-2 text-sm border rounded resize-none h-20"
          />
          <p className="text-xs text-gray-400 mt-1">
            Notes help explain why market signals may not fully apply
          </p>
        </div>
        
        {/* How this affects recommendations */}
        <div className="p-3 bg-blue-50 rounded-lg">
          <div className="flex items-start gap-2">
            <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800">
              <strong>How this affects recommendations:</strong>
              <ul className="mt-1 space-y-1 text-xs">
                <li>• Low coverage (&lt;50%) - More aggressive "Raise" signals</li>
                <li>• High coverage (&gt;80%) - More patience on "Hold"</li>
                <li>• Critical urgency - Dampens "Lower" signals</li>
                <li>• Comfortable + High coverage - Full "Lower" signals</li>
              </ul>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Compact reality layer summary for dashboard
 */
export function RealityLayerSummary({ coverage }: { coverage: CoverageState }) {
  const urgencyColor = {
    comfortable: 'bg-green-100 text-green-800',
    tight: 'bg-amber-100 text-amber-800',
    critical: 'bg-red-100 text-red-800',
  }[coverage.urgency];
  
  return (
    <div className="flex items-center gap-4 text-sm">
      <div className="flex items-center gap-2">
        <span className="text-gray-500">Coverage:</span>
        <span className={`font-medium ${
          coverage.currentCoverage < 50 ? 'text-red-600' :
          coverage.currentCoverage < 80 ? 'text-amber-600' :
          'text-green-600'
        }`}>
          {coverage.currentCoverage}%
        </span>
      </div>
      <Badge className={urgencyColor}>
        {coverage.urgency}
      </Badge>
    </div>
  );
}
