// ============================================
// DATA ADAPTER INTERFACES
// ============================================

import { PricePoint, Region, Category, SaleyardRecord, Grid } from '../types';

/**
 * Base interface for all data adapters
 */
export interface DataAdapter {
  name: string;
  description: string;
  
  /**
   * Check if the adapter is available and can fetch data
   */
  isAvailable(): Promise<boolean>;
  
  /**
   * Fetch current prices for a category and region
   */
  fetchPrices(category: Category, region?: Region): Promise<PricePoint[]>;
}

/**
 * Interface for adapters that can fetch saleyard data
 */
export interface SaleyardAdapter extends DataAdapter {
  fetchSaleyardData(region?: Region): Promise<SaleyardRecord[]>;
}

/**
 * Interface for adapters that can fetch grid data
 */
export interface GridAdapter extends DataAdapter {
  fetchGridData(category: Category, region?: Region): Promise<Grid[]>;
}

/**
 * Interface for adapters that support manual upload
 */
export interface UploadAdapter {
  name: string;
  
  /**
   * Parse uploaded CSV data
   */
  parseCSV(csvContent: string, type: 'grid' | 'saleyard'): Promise<ParsedUpload>;
  
  /**
   * Validate and process parsed data
   */
  processUpload(data: ParsedUpload): Promise<PricePoint[]>;
}

/**
 * Parsed upload data structure
 */
export interface ParsedUpload {
  type: 'grid' | 'saleyard';
  rows: Record<string, unknown>[];
  columns: string[];
  mappings: ColumnMapping[];
  errors: string[];
  warnings: string[];
}

/**
 * Column mapping for CSV imports
 */
export interface ColumnMapping {
  sourceColumn: string;
  targetField: string;
  transform?: (value: unknown) => unknown;
  required: boolean;
}

/**
 * Adapter registry entry
 */
export interface AdapterRegistryEntry {
  adapter: DataAdapter;
  priority: number;       // Lower = higher priority
  enabled: boolean;
  lastRun?: Date;
  lastError?: string;
}

/**
 * Ingestion result from an adapter
 */
export interface IngestionResult {
  source: string;
  success: boolean;
  rowsIngested: number;
  errors: string[];
  timestamp: Date;
  durationMs: number;       // milliseconds
}
