// ============================================
// CORE TYPES FOR RED MEAT PROCUREMENT OS
// ============================================

// Geographic and Category Types
export type Region = 'NSW' | 'VIC' | 'QLD' | 'SA' | 'WA' | 'NT';
export type Category = 'cattle' | 'lamb';
export type Channel = 'grid' | 'saleyard' | 'direct';

// ============================================
// DATA PROVENANCE & TRUST (FIX 1)
// ============================================

/**
 * Data health status - displayed prominently on every value
 */
export type DataHealth = 'live' | 'stale' | 'fallback';

/**
 * Provenance information attached to every displayed value
 * This is NON-NEGOTIABLE for trust
 */
export interface DataProvenance {
  source: string;           // e.g., "MLA API", "Manual Upload", "Mock Fallback"
  sourceType: 'live' | 'manual' | 'fallback';
  lastUpdated: Date;
  ageMinutes: number;       // Computed from lastUpdated
  health: DataHealth;       // Computed: <15min=live, <240min=stale, else=fallback
  confidence: number;       // 0-100, degraded if stale
  isStale: boolean;         // Helper flag
  isFallback: boolean;      // Helper flag
}

/**
 * Effective price breakdown - must be inspectable on click/hover
 */
export interface PriceBreakdown {
  basePrice: number;        // Raw price from source (c/kg)
  freightAdjustment: number; // Transport cost (c/kg)
  conversionFactor: number; // Dressing % if applicable
  effectivePrice: number;   // Final delivered c/kg
  assumptions: {
    freightRate: number;    // $/km
    distance: number;       // km
    dressingPct?: number;   // % if converted
    weightBand?: string;    // e.g., "280-320kg"
  };
  sanityCheck: {
    isNormal: boolean;      // Within expected bounds
    warning?: string;       // e.g., "Price 15% above 12-month average"
  };
}

// ============================================
// SUGGESTED MOVES (FIX 3)
// ============================================

/**
 * Every region/category MUST have a suggested move
 * This is the primary actionable output
 */
export type MoveAction = 'hold' | 'raise' | 'lower';

export interface SuggestedMove {
  region: Region;
  category: Category;
  action: MoveAction;
  magnitude: {
    min: number;            // e.g., -5
    max: number;            // e.g., -10
  };
  reasons: string[];        // MAX 3 bullets
  confidence: number;       // 0-100
  confidenceNote?: string;  // e.g., "Low confidence: WA data is signal-only"
  provenance: DataProvenance;
  priceBreakdown: PriceBreakdown;
}

// ============================================
// REALITY LAYER (FIX 2)
// ============================================

/**
 * Operational constraints that modify recommendations
 * Simple inputs, NOT an ERP
 */
export type UrgencyLevel = 'comfortable' | 'tight' | 'critical';

export interface CoverageState {
  weeklyKillTarget: number;     // Head or tonnes
  currentCoverage: number;      // % of target secured
  urgency: UrgencyLevel;
  executionNotes?: string;      // Free text: relationship cattle, spec risk, etc.
  lastUpdated: Date;
}

/**
 * How reality layer modifies recommendations
 */
export interface RealityAdjustment {
  originalAction: MoveAction;
  adjustedAction: MoveAction;
  originalMagnitude: { min: number; max: number };
  adjustedMagnitude: { min: number; max: number };
  reason: string;               // e.g., "Urgency is Critical: Raised aggressiveness"
  urgencyImpact: string;
  coverageImpact: string;
}

// ============================================
// AUDIT LOG (FIX 7)
// ============================================

export type AuditEventType = 
  | 'grid_change'
  | 'alert_triggered'
  | 'alert_acknowledged'
  | 'data_ingestion'
  | 'data_failure'
  | 'regime_shift'
  | 'move_change'
  | 'email_sent';

export interface AuditEvent {
  id: string;
  timestamp: Date;
  type: AuditEventType;
  description: string;
  details?: Record<string, unknown>;
  userId?: string;
}

// ============================================
// EMAIL DIGEST (FIX 6)
// ============================================

export interface DailyDigest {
  date: Date;
  todayBrief: string[];         // 5 bullets
  suggestedMoves: SuggestedMove[];
  keyRisks: string[];
  regimeStatus: string;
  appLink: string;
}

export interface AlertEmail {
  timestamp: Date;
  reason: 'move_change' | 'confidence_drop' | 'regime_shift';
  title: string;
  body: string;
  previousState?: string;
  newState: string;
}

// ============================================
// ORIGINAL TYPES (Enhanced)
// ============================================

// Price Data Types
export interface PricePoint {
  id: string;
  date: Date;
  region: Region;
  category: Category;
  channel: Channel;
  basePrice: number;           // c/kg dressed weight
  effectivePrice: number;      // After transport adjustment
  transportCost: number;       // c/kg
  confidence: number;          // 0-100
  source: string;              // Adapter that provided data
  provenance: DataProvenance;  // ADDED: Full provenance info
  breakdown: PriceBreakdown;   // ADDED: Inspectable calculation
  metadata?: Record<string, unknown>;
}

export interface ChannelComparison {
  region: Region;
  category: Category;
  date: Date;
  grid: PricePoint | null;
  saleyard: PricePoint | null;
  direct: PricePoint | null;
  basisGridToSaleyard: number | null;  // Positive = grid premium
  basisGridToDirect: number | null;
  recommendation: ChannelRecommendation;
}

export interface ChannelRecommendation {
  preferredChannel: Channel;
  reason: string;
  savingsVsGrid: number;       // c/kg potential savings
  confidence: number;          // 0-100
  signal: 'strong_buy' | 'buy' | 'neutral' | 'avoid' | 'strong_avoid';
}

// Regime and Alert Types
export type RegimeType = 
  | 'supply_driven' 
  | 'demand_driven' 
  | 'fx_driven' 
  | 'liquidity_driven' 
  | 'shock_driven'
  | 'neutral';

export interface RegimeState {
  current: RegimeType;
  confidence: number;          // 0-100
  indicators: RegimeIndicator[];
  since: Date;
  description: string;
}

export interface RegimeIndicator {
  name: string;
  value: number;
  change: number;              // % change
  direction: 'up' | 'down' | 'flat';
  impact: 'bullish' | 'bearish' | 'neutral';
}

export type AlertType = 
  | 'divergence'               // Unusual basis spread
  | 'sudden_move'              // Large price movement
  | 'regime_shift'             // Market regime changed
  | 'data_stale'               // Data not updating
  | 'opportunity';             // Buying opportunity

export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface Alert {
  id: string;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  description: string;
  region?: Region;
  category?: Category;
  channel?: Channel;
  value?: number;
  threshold?: number;
  suggestedAction: string;
  createdAt: Date;
  acknowledged: boolean;
}

// Today Brief Types
export interface TodayBrief {
  date: Date;
  bullets: BriefBullet[];
  regime: RegimeState;
  topRecommendation: {
    cattle: ChannelRecommendation & { region: Region };
    lamb: ChannelRecommendation & { region: Region };
  };
  marketSentiment: 'bullish' | 'bearish' | 'neutral';
  dataFreshness: 'live' | 'recent' | 'stale';
}

export interface BriefBullet {
  icon: 'arrow_up' | 'arrow_down' | 'alert' | 'info' | 'check';
  text: string;
  importance: 'high' | 'medium' | 'low';
}

// Grid and Upload Types
export interface Grid {
  id: string;
  name: string;
  category: Category;
  region: Region;
  uploadedAt: Date;
  effectiveFrom: Date;
  effectiveTo: Date | null;
  prices: GridPrice[];
  metadata?: Record<string, unknown>;
}

export interface GridPrice {
  grade: string;
  weight_min: number;
  weight_max: number;
  price: number;               // c/kg
  conditions?: string;
}

export interface SaleyardRecord {
  id: string;
  date: Date;
  region: Region;
  category: Category;
  saleyard_name: string;
  head_count: number;
  avg_price: number;           // c/kg
  top_price: number;
  low_price: number;
  source: string;
}

// Transport and Settings Types
export interface TransportSettings {
  region: Region;
  destination: string;
  distance_km: number;
  base_rate_per_km: number;    // $/km for a full truck
  fuel_surcharge_pct: number;
  avg_head_per_truck: number;
  avg_kg_per_head: number;
  effective_cost_per_kg: number; // Calculated
}

export interface AlertThreshold {
  id: string;
  alert_type: AlertType;
  metric: string;
  operator: 'gt' | 'lt' | 'gte' | 'lte' | 'eq' | 'change_pct';
  value: number;
  enabled: boolean;
}

// API Response Types
export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
  timestamp: Date;
}

// Adapter Types
export interface DataAdapter {
  name: string;
  fetchPrices(category: Category, region: Region): Promise<PricePoint[]>;
  isAvailable(): Promise<boolean>;
}

// Chart Data Types
export interface SparklineData {
  date: string;
  value: number;
}

export interface BasisChartData {
  date: string;
  gridToSaleyard: number;
  gridToDirect: number;
}

// Database Row Types (matching Supabase schema)
export interface DbPriceRecord {
  id: string;
  created_at: string;
  date: string;
  region: Region;
  category: Category;
  channel: Channel;
  base_price: number;
  effective_price: number;
  transport_cost: number;
  confidence: number;
  source: string;
  metadata: Record<string, unknown> | null;
}

export interface DbGridRecord {
  id: string;
  created_at: string;
  name: string;
  category: Category;
  region: Region;
  effective_from: string;
  effective_to: string | null;
  prices: GridPrice[];
  metadata: Record<string, unknown> | null;
}

export interface DbAlertRecord {
  id: string;
  created_at: string;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  description: string;
  region: Region | null;
  category: Category | null;
  channel: Channel | null;
  value: number | null;
  threshold: number | null;
  suggested_action: string;
  acknowledged: boolean;
}
