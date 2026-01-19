// ============================================
// PROCUREMENT HISTORY TYPES
// Data layer for AI agent institutional intelligence
// ============================================

/**
 * Procurement channel types (globally applicable)
 */
export type ProcurementChannel = 
  | 'grid'           // Processor grid pricing
  | 'direct'         // Direct from producer
  | 'contracted'     // Forward/annual contracts
  | 'spot'           // Spot market purchases
  | 'wholesale'      // Wholesale market
  | 'auction'        // Live or online auction
  | 'tender'         // Tender process
  | 'integrated'     // Vertically integrated supply
  | 'other';

/**
 * Contract types
 */
export type ContractType = 
  | 'spot'
  | 'forward'
  | 'weekly'
  | 'monthly'
  | 'quarterly'
  | 'annual'
  | 'multi_year';

/**
 * Supplier types (globally applicable)
 */
export type SupplierType = 
  | 'producer'       // Primary producer/farmer
  | 'feedlot'        // Feedlot operator
  | 'agent'          // Livestock agent/broker
  | 'processor'      // Meat processor
  | 'wholesaler'     // Wholesale distributor
  | 'cooperative'    // Producer cooperative
  | 'trader'         // Commodity trader
  | 'integrated'     // Vertically integrated
  | 'other';

/**
 * Market conditions for regime analysis
 */
export type MarketConditions = 
  | 'tight_supply'
  | 'normal'
  | 'oversupply'
  | 'disrupted'
  | 'volatile'
  | 'transitional';

/**
 * Urgency level at time of procurement
 */
export type UrgencyLevel = 
  | 'planned'        // Scheduled, no pressure
  | 'opportunistic'  // Taking advantage of conditions
  | 'urgent'         // Short timeframe needed
  | 'emergency';     // Critical immediate need

/**
 * Price unit (globally applicable)
 */
export type PriceUnit = 
  | 'ckg_dw'         // Cents per kg dressed weight
  | 'ckg_lw'         // Cents per kg live weight
  | 'dkg_dw'         // Dollars per kg dressed weight
  | 'dkg_lw'         // Dollars per kg live weight
  | 'head'           // Per head
  | 'tonne'          // Per tonne
  | 'carton'         // Per carton
  | 'unit';          // Generic unit

/**
 * Volume unit
 */
export type VolumeUnit = 
  | 'head'
  | 'kg'
  | 'tonnes'
  | 'cartons'
  | 'units';

/**
 * Core procurement transaction record
 * This is the fundamental data unit the agent reads
 */
export interface ProcurementTransaction {
  id: string;
  
  // Transaction identification
  transactionDate: Date;
  transactionRef?: string;
  
  // Supplier
  supplierId?: string;
  supplierName?: string;
  supplierGroup?: string;
  supplierType?: SupplierType;
  
  // Channel
  channel: ProcurementChannel;
  contractType?: ContractType;
  
  // Product
  category: string;                    // Flexible category (cattle, lamb, pork, seafood, etc.)
  productClass?: string;
  specification?: string;
  
  // Location
  region: string;
  plantId?: string;
  originLocation?: string;
  
  // Pricing
  pricePerUnit?: number;
  priceUnit: PriceUnit;
  currency: string;
  totalValue?: number;
  
  // Volume
  volumeQuantity?: number;
  volumeUnit: VolumeUnit;
  estimatedWeightKg?: number;
  
  // Outcome (post-delivery)
  qualityScore?: number;
  qualityGrade?: string;
  deliveryVarianceDays?: number;       // Negative = early, Positive = late
  rejectionRate?: number;
  
  // Context
  marketConditions?: MarketConditions;
  urgencyLevel?: UrgencyLevel;
  
  // Metadata
  notes?: string;
  tags?: string[];
  
  // System
  createdAt: Date;
  createdBy?: string;
  source: 'manual' | 'csv_import' | 'api' | 'erp_sync';
  batchId?: string;
}

/**
 * Import batch tracking
 */
export interface ImportBatch {
  id: string;
  filename: string;
  rowsImported: number;
  rowsFailed: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  errorLog?: string;
  createdAt: Date;
  completedAt?: Date;
  createdBy?: string;
}

/**
 * CSV import row (matches expected CSV format)
 */
export interface ProcurementCSVRow {
  transaction_date: string;            // YYYY-MM-DD
  transaction_ref?: string;
  supplier_id?: string;
  supplier_name?: string;
  supplier_group?: string;
  supplier_type?: string;
  channel: string;
  contract_type?: string;
  category: string;
  product_class?: string;
  specification?: string;
  region: string;
  plant_id?: string;
  origin_location?: string;
  price_per_unit?: string;
  price_unit?: string;
  currency?: string;
  total_value?: string;
  volume_quantity?: string;
  volume_unit?: string;
  estimated_weight_kg?: string;
  quality_score?: string;
  quality_grade?: string;
  delivery_variance_days?: string;
  rejection_rate?: string;
  market_conditions?: string;
  urgency_level?: string;
  notes?: string;
  tags?: string;
}

/**
 * Validation result for import
 */
export interface ImportValidationResult {
  isValid: boolean;
  row: number;
  errors: string[];
  warnings: string[];
  parsed?: Partial<ProcurementTransaction>;
}

// ============================================
// AGENT INSIGHT TYPES
// ============================================

/**
 * Insight types the agent can generate
 */
export type InsightType = 
  | 'pattern'              // Observed recurring pattern
  | 'warning'              // Potential risk or concern
  | 'observation'          // Neutral observation
  | 'post_mortem'          // Analysis of past outcomes
  | 'regime_behaviour'     // How behaviour changed with conditions
  | 'efficiency_note';     // Effectiveness observation

/**
 * Insight categories
 */
export type InsightCategory = 
  | 'supplier'
  | 'channel'
  | 'timing'
  | 'regime'
  | 'cost'
  | 'reliability'
  | 'substitution';

/**
 * Insight severity
 */
export type InsightSeverity = 
  | 'info'                 // Informational
  | 'notable'              // Worth noting
  | 'warning'              // Potential concern
  | 'significant';         // Important finding

/**
 * Confidence level for insights
 */
export type ConfidenceLevel = 'high' | 'medium' | 'low';

/**
 * Agent-generated insight
 * NEVER contains recommendations, only observations
 */
export interface AgentInsight {
  id: string;
  
  // Classification
  insightType: InsightType;
  category: InsightCategory;
  severity: InsightSeverity;
  
  // Context (what this applies to)
  appliesToRegion?: string;
  appliesToCategory?: string;
  appliesToChannel?: ProcurementChannel;
  appliesToSupplier?: string;
  
  // Content
  title: string;                       // Short headline
  summary: string;                     // Main insight text
  evidenceSummary?: string;            // High-level evidence (not raw data)
  confidenceLevel: ConfidenceLevel;
  
  // Time relevance
  observationPeriodStart?: Date;
  observationPeriodEnd?: Date;
  isCurrent: boolean;
  
  // Metadata
  generatedAt: Date;
  expiresAt?: Date;
  transactionCount: number;            // How many transactions informed this
  
  // Display
  displayContext: string;              // Where to show this
  priority: number;                    // 1-100
}

/**
 * Supplier performance summary (agent-generated)
 */
export interface SupplierPerformanceSummary {
  supplierId: string;
  supplierName?: string;
  
  // Volume
  totalTransactions: number;
  totalVolumeKg?: number;
  firstTransaction?: Date;
  lastTransaction?: Date;
  
  // Price
  avgPriceIndex?: number;              // Relative to market
  priceVariance?: number;
  
  // Reliability
  avgDeliveryVarianceDays?: number;
  onTimeRate?: number;
  rejectionRateAvg?: number;
  
  // Classifications
  reliabilityClass?: 'reliable' | 'variable' | 'unreliable';
  costClass?: 'competitive' | 'market' | 'premium';
  
  // Regime behaviour
  performsWellIn?: MarketConditions[];
  performsPoorlyIn?: MarketConditions[];
  
  // Metadata
  calculatedAt: Date;
}

/**
 * Channel effectiveness summary (agent-generated)
 */
export interface ChannelEffectivenessSummary {
  channel: ProcurementChannel;
  category: string;
  region: string;
  
  // Usage
  transactionCount: number;
  volumeShare?: number;
  
  // Cost
  avgCostIndex?: number;
  costVariance?: number;
  
  // Reliability
  avgFillRate?: number;
  leadTimeAvgDays?: number;
  
  // Regime performance
  effectiveInRegimes?: MarketConditions[];
  ineffectiveInRegimes?: MarketConditions[];
  
  // Classification
  effectivenessClass?: 
    | 'highly_effective' 
    | 'effective' 
    | 'conditional' 
    | 'ineffective';
  
  // Metadata
  calculatedAt: Date;
  observationStart?: Date;
  observationEnd?: Date;
}

/**
 * Query parameters for procurement history
 */
export interface ProcurementHistoryQuery {
  startDate?: Date;
  endDate?: Date;
  suppliers?: string[];
  channels?: ProcurementChannel[];
  categories?: string[];
  regions?: string[];
  marketConditions?: MarketConditions[];
  limit?: number;
  offset?: number;
}
