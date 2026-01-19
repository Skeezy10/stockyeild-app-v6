// ============================================
// MANUAL UPLOAD ADAPTER
// Processes CSV uploads for grids and saleyard data
// ============================================

import { UploadAdapter, ParsedUpload, ColumnMapping } from './types';
import { PricePoint, Region, Category, Channel, GridPrice } from '../types';
import { createPricePoint } from '../pricing/calculator';
import { REGIONS, CATEGORIES, GRID_CSV_COLUMNS, SALEYARD_CSV_COLUMNS } from '../constants';
import { parseNumber } from '../utils';
import Papa from 'papaparse';

export class ManualAdapter implements UploadAdapter {
  name = 'ManualAdapter';
  
  /**
   * Parse CSV content into structured data
   */
  async parseCSV(csvContent: string, type: 'grid' | 'saleyard'): Promise<ParsedUpload> {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    // Parse CSV
    const parsed = Papa.parse(csvContent, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.toLowerCase().trim().replace(/\s+/g, '_'),
    });
    
    if (parsed.errors.length > 0) {
      errors.push(...parsed.errors.map(e => `Row ${e.row}: ${e.message}`));
    }
    
    const rows = parsed.data as Record<string, unknown>[];
    const columns = parsed.meta.fields ?? [];
    
    // Generate column mappings
    const mappings = this.generateMappings(columns, type);
    
    // Validate required columns
    const requiredColumns = type === 'grid' 
      ? GRID_CSV_COLUMNS.required 
      : SALEYARD_CSV_COLUMNS.required;
    
    for (const required of requiredColumns) {
      const mapped = mappings.find(m => m.targetField === required);
      if (!mapped || !columns.includes(mapped.sourceColumn)) {
        errors.push(`Missing required column: ${required}`);
      }
    }
    
    // Add warnings for unexpected columns
    const expectedColumns = type === 'grid'
      ? [...GRID_CSV_COLUMNS.required, ...GRID_CSV_COLUMNS.optional]
      : [...SALEYARD_CSV_COLUMNS.required, ...SALEYARD_CSV_COLUMNS.optional];
    
    for (const col of columns) {
      if (!expectedColumns.includes(col) && !this.isCommonVariant(col, expectedColumns)) {
        warnings.push(`Unexpected column: ${col} (will be ignored)`);
      }
    }
    
    return {
      type,
      rows,
      columns,
      mappings,
      errors,
      warnings,
    };
  }
  
  /**
   * Process parsed data into PricePoints
   */
  async processUpload(data: ParsedUpload): Promise<PricePoint[]> {
    if (data.errors.length > 0) {
      throw new Error(`Cannot process upload with errors: ${data.errors.join(', ')}`);
    }
    
    if (data.type === 'grid') {
      return this.processGridUpload(data);
    } else {
      return this.processSaleyardUpload(data);
    }
  }
  
  /**
   * Process grid CSV into price points
   */
  private processGridUpload(data: ParsedUpload): PricePoint[] {
    const prices: PricePoint[] = [];
    
    for (let i = 0; i < data.rows.length; i++) {
      const row = data.rows[i];
      
      try {
        // Extract values using mappings
        const grade = this.getValue(row, 'grade', data.mappings) as string;
        const priceValue = this.getValue(row, 'price', data.mappings);
        const price = parseNumber(priceValue as string | number | undefined, 0);
        const region = this.normalizeRegion(
          this.getValue(row, 'region', data.mappings) as string ?? 'NSW'
        );
        const category = this.normalizeCategory(
          this.getValue(row, 'category', data.mappings) as string ?? 'cattle'
        );
        
        if (!grade || price <= 0) {
          continue; // Skip invalid rows
        }
        
        // Create price point
        prices.push(createPricePoint(
          price,
          region,
          category,
          'grid',
          'ManualUpload',
          70, // Default confidence for uploads
          new Date(),
          { grade, uploadRow: i + 1 }
        ));
        
      } catch (err) {
        console.warn(`Error processing row ${i + 1}:`, err);
      }
    }
    
    return prices;
  }
  
  /**
   * Process saleyard CSV into price points
   */
  private processSaleyardUpload(data: ParsedUpload): PricePoint[] {
    const prices: PricePoint[] = [];
    
    for (let i = 0; i < data.rows.length; i++) {
      const row = data.rows[i];
      
      try {
        // Extract values
        const dateStr = this.getValue(row, 'date', data.mappings) as string;
        const region = this.normalizeRegion(
          this.getValue(row, 'region', data.mappings) as string
        );
        const avgPriceValue = this.getValue(row, 'avg_price', data.mappings);
        const avgPrice = parseNumber(avgPriceValue as string | number | undefined, 0);
        const category = this.normalizeCategory(
          this.getValue(row, 'category', data.mappings) as string ?? 'cattle'
        );
        const saleyardName = this.getValue(row, 'saleyard_name', data.mappings) as string ?? 'Unknown';
        const headCountValue = this.getValue(row, 'head_count', data.mappings);
        const headCount = parseNumber(headCountValue as string | number | undefined, 0);
        
        if (!region || avgPrice <= 0) {
          continue;
        }
        
        // Parse date
        const date = this.parseDate(dateStr);
        
        // Create price point
        prices.push(createPricePoint(
          avgPrice,
          region,
          category,
          'saleyard',
          'ManualUpload',
          65, // Slightly lower confidence for saleyard data
          date,
          { 
            saleyardName, 
            headCount,
            uploadRow: i + 1 
          }
        ));
        
      } catch (err) {
        console.warn(`Error processing row ${i + 1}:`, err);
      }
    }
    
    return prices;
  }
  
  /**
   * Generate column mappings based on detected columns
   */
  private generateMappings(columns: string[], type: 'grid' | 'saleyard'): ColumnMapping[] {
    const mappings: ColumnMapping[] = [];
    const targetFields = type === 'grid'
      ? [...GRID_CSV_COLUMNS.required, ...GRID_CSV_COLUMNS.optional]
      : [...SALEYARD_CSV_COLUMNS.required, ...SALEYARD_CSV_COLUMNS.optional];
    
    for (const target of targetFields) {
      // Find matching column (exact or common variant)
      const sourceColumn = this.findMatchingColumn(columns, target);
      
      if (sourceColumn) {
        mappings.push({
          sourceColumn,
          targetField: target,
          required: type === 'grid' 
            ? GRID_CSV_COLUMNS.required.includes(target)
            : SALEYARD_CSV_COLUMNS.required.includes(target),
        });
      }
    }
    
    return mappings;
  }
  
  /**
   * Find a column that matches the target field
   */
  private findMatchingColumn(columns: string[], target: string): string | null {
    // Exact match
    if (columns.includes(target)) return target;
    
    // Common variants
    const variants: Record<string, string[]> = {
      'price': ['price_ckg', 'cents_per_kg', 'ckg', 'price_cents', 'grid_price'],
      'avg_price': ['average_price', 'avg', 'price', 'average'],
      'region': ['state', 'location', 'area'],
      'category': ['type', 'species', 'livestock_type'],
      'date': ['sale_date', 'market_date', 'report_date'],
      'grade': ['classification', 'class', 'spec', 'grid_grade'],
      'weight_min': ['min_weight', 'weight_from', 'min_cw'],
      'weight_max': ['max_weight', 'weight_to', 'max_cw'],
      'head_count': ['count', 'head', 'yarding', 'number'],
      'saleyard_name': ['saleyard', 'market', 'sale_name'],
    };
    
    const targetVariants = variants[target] ?? [];
    for (const variant of targetVariants) {
      if (columns.includes(variant)) return variant;
    }
    
    return null;
  }
  
  /**
   * Check if column is a common variant of expected columns
   */
  private isCommonVariant(column: string, expected: string[]): boolean {
    const allVariants = [
      'price_ckg', 'cents_per_kg', 'average_price', 'state', 'location',
      'type', 'species', 'sale_date', 'classification', 'class',
      'min_weight', 'max_weight', 'count', 'head', 'market'
    ];
    return allVariants.includes(column);
  }
  
  /**
   * Get value from row using mappings
   */
  private getValue(
    row: Record<string, unknown>, 
    targetField: string,
    mappings: ColumnMapping[]
  ): unknown {
    const mapping = mappings.find(m => m.targetField === targetField);
    if (!mapping) return undefined;
    return row[mapping.sourceColumn];
  }
  
  /**
   * Normalize region string to Region type
   */
  private normalizeRegion(region: string | undefined): Region {
    if (!region) return 'NSW';
    
    const upper = region.toUpperCase().trim();
    
    // Handle full names
    const nameMap: Record<string, Region> = {
      'NEW SOUTH WALES': 'NSW',
      'VICTORIA': 'VIC',
      'QUEENSLAND': 'QLD',
      'SOUTH AUSTRALIA': 'SA',
      'WESTERN AUSTRALIA': 'WA',
      'NORTHERN TERRITORY': 'NT',
    };
    
    if (nameMap[upper]) return nameMap[upper];
    if (REGIONS.includes(upper as Region)) return upper as Region;
    
    return 'NSW'; // Default
  }
  
  /**
   * Normalize category string
   */
  private normalizeCategory(category: string | undefined): Category {
    if (!category) return 'cattle';
    
    const lower = category.toLowerCase().trim();
    
    if (lower.includes('lamb') || lower.includes('sheep')) return 'lamb';
    if (lower.includes('cattle') || lower.includes('beef')) return 'cattle';
    
    return 'cattle'; // Default
  }
  
  /**
   * Parse date from various formats
   */
  private parseDate(dateStr: string | undefined): Date {
    if (!dateStr) return new Date();
    
    // Try standard parsing
    const parsed = new Date(dateStr);
    if (!isNaN(parsed.getTime())) return parsed;
    
    // Try DD/MM/YYYY format
    const parts = dateStr.split(/[\/\-]/);
    if (parts.length === 3) {
      const [d, m, y] = parts;
      const date = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
      if (!isNaN(date.getTime())) return date;
    }
    
    return new Date(); // Default to now
  }
}

// Singleton instance
let manualAdapterInstance: ManualAdapter | null = null;

export function getManualAdapter(): ManualAdapter {
  if (!manualAdapterInstance) {
    manualAdapterInstance = new ManualAdapter();
  }
  return manualAdapterInstance;
}
