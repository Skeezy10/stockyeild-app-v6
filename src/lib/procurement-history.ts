// ============================================
// PROCUREMENT HISTORY DATA LAYER
// Append-only store for institutional learning
// ============================================

import { Region, Category, Channel } from './types';

/**
 * Procurement Transaction Record
 * 
 * This is the core unit of historical data the AI agent learns from.
 * Designed to be flexible across:
 * - Processors
 * - Wholesalers
 * - Exporters
 * - Vertically integrated groups
 * - Other institutional buyers
 */
export interface ProcurementTransaction {
  id: string;
  
  // Temporal
  transactionDate: Date;
  weekNumber?: number;          // ISO week for aggregation
  yearMonth?: string;           // YYYY-MM for aggregation
  
  // Supplier/Source
  supplierId?: string;          // Internal supplier code
  supplierName?: string;        // Human-readable name
  supplierGroup?: string;       // Parent group or category
  supplierType?: SupplierType;  // Classification
  
  // Procurement Channel
  channel: ProcurementChannel;
  subChannel?: string;          // More specific classification
  contractRef?: string;         // Contract or order reference
  
  // Product/Category
  category: string;             // Flexible: cattle, lamb, pork, etc.
  productClass?: string;        // Sub-category: yearling, heavy steer, etc.
  specification?: string;       // Spec details: MSA, HGP-free, etc.
  
  // Location
  region?: string;              // Region or state
  plant?: string;               // Processing plant or depot
  originRegion?: string;        // Where product originated
  
  // Commercial
  unitPrice: number;            // Price per unit (interpretation flexible)
  priceUnit: PriceUnit;         // Unit of price
  volume: number;               // Quantity
  volumeUnit: VolumeUnit;       // Unit of volume
  totalValue?: number;          // Calculated: unitPrice × volume
  
  // Market Context (at time of transaction)
  marketIndicator?: number;     // Relevant market price at time
  indicatorName?: string;       // e.g., EYCI, ESTLI
  marketRegime?: string;        // If known: supply_driven, etc.
  
  // Outcome/Quality (optional, for learning)
  qualityScore?: number;        // 0-100 if assessed
  deliveryVariance?: number;    // Days early/late
  volumeVariance?: number;      // % over/under ordered
  executionNotes?: string;      // Free text
  
  // Metadata
  dataSource: DataSource;       // How this record was ingested
  importedAt: Date;
  importBatchId?: string;
  confidence: number;           // 0-100 data quality score
}

/**
 * Supplier type classification
 */
export type SupplierType = 
  | 'producer'              // Direct from farm
  | 'feedlot'               // Feedlot operator
  | 'saleyard'              // Saleyard purchase
  | 'agent'                 // Buying agent
  | 'wholesaler'            // Wholesale supplier
  | 'processor'             // Another processor
  | 'contracted'            // Long-term contracted supplier
  | 'spot'                  // Spot market
  | 'other';

/**
 * Procurement channel classification
 */
export type ProcurementChannel =
  | 'grid'                  // Processor grid
  | 'direct'                // Direct from producer
  | 'saleyard'              // Saleyard auction
  | 'wholesale'             // Wholesale market
  | 'contract'              // Forward contract
  | 'spot'                  // Spot purchase
  | 'transfer'              // Internal transfer
  | 'import'                // Imported product
  | 'other';

/**
 * Price unit options
 */
export type PriceUnit =
  | 'ckg_dw'                // Cents per kg dressed weight
  | 'ckg_lw'                // Cents per kg live weight
  | 'dkg_dw'                // Dollars per kg dressed weight
  | 'dkg_lw'                // Dollars per kg live weight
  | 'per_head'              // Dollars per head
  | 'per_carton'            // Dollars per carton
  | 'per_unit'              // Generic per unit
  | 'other';

/**
 * Volume unit options
 */
export type VolumeUnit =
  | 'head'                  // Number of head
  | 'kg'                    // Kilograms
  | 'tonnes'                // Metric tonnes
  | 'cartons'               // Cartons
  | 'units'                 // Generic units
  | 'other';

/**
 * Data source classification
 */
export type DataSource =
  | 'csv_upload'            // Batch CSV upload
  | 'manual_entry'          // Manual UI entry
  | 'api_integration'       // API/ERP integration
  | 'erp_sync'              // ERP system sync
  | 'legacy_import';        // One-time legacy import

// ============================================
// AGGREGATED VIEWS FOR AGENT LEARNING
// ============================================

/**
 * Supplier performance summary
 */
export interface SupplierPerformance {
  supplierId: string;
  supplierName: string;
  supplierType: SupplierType;
  
  transactionCount: number;
  totalVolume: number;
  totalValue: number;
  
  avgPrice: number;
  priceStdDev: number;
  priceVsMarket: number;        // % above/below market indicator
  
  avgQualityScore?: number;
  deliveryReliability?: number; // % on-time
  volumeConsistency?: number;   // % within tolerance
  
  regimePerformance: {
    regime: string;
    avgPriceVsMarket: number;
    transactionCount: number;
  }[];
  
  lastTransaction: Date;
  relationshipLength: number;   // Months
}

/**
 * Channel effectiveness summary
 */
export interface ChannelEffectiveness {
  channel: ProcurementChannel;
  
  transactionCount: number;
  totalVolume: number;
  volumeShare?: number;         // % of total procurement volume
  
  avgPriceVsMarket: number;     // % above/below market
  priceVariability: number;     // Coefficient of variation
  
  volumeReliability: number;    // % of requested volume achieved
  qualityConsistency: number;   // Std dev of quality scores
  
  effectiveInRegimes: string[];
  ineffectiveInRegimes: string[];
  
  seasonalPattern?: {
    month: number;
    avgPriceVsMarket: number;
    volumeShare: number;
  }[];
}

/**
 * Timing pattern summary
 */
export interface TimingPattern {
  pattern: string;              // Description
  observation: string;          // What was observed
  
  historicalOutcome: 'effective' | 'ineffective' | 'neutral' | 'variable';
  confidence: number;
  sampleSize: number;
  
  context: {
    regime?: string;
    season?: string;
    condition?: string;
  };
}

/**
 * Behaviour classification
 */
export type BehaviourClassification =
  | 'historically_effective'
  | 'historically_inefficient'
  | 'high_variance'
  | 'conditionally_effective'
  | 'insufficient_data'
  | 'neutral';

// ============================================
// INSIGHT TYPES (What the agent surfaces)
// ============================================

/**
 * Procurement insight from the AI agent
 * 
 * This is how the agent communicates with users.
 * Language is observational, never prescriptive.
 */
export interface ProcurementInsight {
  id: string;
  type: InsightType;
  category: InsightCategory;
  
  // Content
  title: string;                // Brief headline
  observation: string;          // What was observed
  historicalContext: string;    // How this compares to history
  implication?: string;         // What this might mean (not recommendation)
  
  // Classification
  classification: BehaviourClassification;
  confidence: number;           // 0-100
  sampleSize: number;           // Transactions analysed
  
  // Relevance
  relevantTo?: {
    channel?: ProcurementChannel;
    supplier?: string;
    region?: string;
    regime?: string;
  };
  
  // Timing
  generatedAt: Date;
  validUntil?: Date;            // When insight should be refreshed
  
  // Evidence (for transparency)
  evidenceSummary?: string;     // How conclusion was reached
  dataRange?: {
    from: Date;
    to: Date;
  };
}

/**
 * Insight types
 */
export type InsightType =
  | 'pattern'                   // Historical pattern observed
  | 'warning'                   // Potential risk or concern
  | 'context'                   // Contextual information
  | 'comparison'                // How current compares to history
  | 'variance'                  // Unusual variance detected
  | 'regime_behaviour';         // Behaviour specific to market regime

/**
 * Insight categories
 */
export type InsightCategory =
  | 'supplier'                  // Supplier-related
  | 'channel'                   // Channel-related
  | 'timing'                    // Timing-related
  | 'cost'                      // Cost/price-related
  | 'execution'                 // Execution/delivery-related
  | 'regime';                   // Market regime-related

// ============================================
// CSV UPLOAD SCHEMA
// ============================================

/**
 * CSV column mapping for procurement history upload
 * Users map their columns to these fields
 */
export const PROCUREMENT_CSV_SCHEMA = {
  required: [
    { field: 'transactionDate', description: 'Date of transaction (YYYY-MM-DD)' },
    { field: 'channel', description: 'Procurement channel (grid, direct, saleyard, etc.)' },
    { field: 'category', description: 'Product category (cattle, lamb, etc.)' },
    { field: 'unitPrice', description: 'Price per unit' },
    { field: 'priceUnit', description: 'Unit of price (ckg_dw, per_head, etc.)' },
    { field: 'volume', description: 'Quantity purchased' },
    { field: 'volumeUnit', description: 'Unit of volume (head, kg, tonnes, etc.)' },
  ],
  optional: [
    { field: 'supplierId', description: 'Your internal supplier code' },
    { field: 'supplierName', description: 'Supplier name' },
    { field: 'supplierGroup', description: 'Supplier parent group' },
    { field: 'supplierType', description: 'Supplier type (producer, feedlot, etc.)' },
    { field: 'subChannel', description: 'More specific channel classification' },
    { field: 'productClass', description: 'Product sub-category' },
    { field: 'specification', description: 'Product specifications' },
    { field: 'region', description: 'Region or state' },
    { field: 'plant', description: 'Processing plant or depot' },
    { field: 'originRegion', description: 'Origin region of product' },
    { field: 'contractRef', description: 'Contract or order reference' },
    { field: 'marketIndicator', description: 'Market price at time of transaction' },
    { field: 'indicatorName', description: 'Name of market indicator' },
    { field: 'qualityScore', description: 'Quality score (0-100)' },
    { field: 'deliveryVariance', description: 'Days early (negative) or late (positive)' },
    { field: 'volumeVariance', description: 'Percent over/under ordered' },
    { field: 'executionNotes', description: 'Notes about the transaction' },
  ],
};

/**
 * Sample CSV format for documentation
 */
export const SAMPLE_CSV_FORMAT = `transactionDate,channel,category,unitPrice,priceUnit,volume,volumeUnit,supplierName,region
2024-01-15,grid,cattle,685,ckg_dw,120,head,ABC Beef,NSW
2024-01-16,saleyard,cattle,672,ckg_dw,85,head,Dubbo Saleyards,NSW
2024-01-18,direct,lamb,795,ckg_dw,200,head,Smith Family Farm,VIC`;
