// ============================================
// PROCUREMENT HISTORY STORE
// Append-only storage with localStorage persistence
// ============================================

import {
  ProcurementTransaction,
  ProcurementChannel,
  SupplierType,
  PriceUnit,
  VolumeUnit,
  DataSource,
} from './procurement-history';
import { generateId } from './utils';
import { parse } from 'date-fns';

// In-memory store (persisted to localStorage)
let transactions: ProcurementTransaction[] = [];
let isLoaded = false;

const STORAGE_KEY = 'procurement_history';
const BATCH_STORAGE_KEY = 'procurement_import_batches';

/**
 * Import batch record
 */
export interface ImportBatch {
  id: string;
  filename: string;
  rowsImported: number;
  rowsFailed: number;
  status: 'pending' | 'completed' | 'partial' | 'failed';
  errors: string[];
  importedAt: Date;
}

let importBatches: ImportBatch[] = [];

// ============================================
// INITIALIZATION
// ============================================

/**
 * Load procurement history from localStorage
 */
export function loadProcurementHistory(): void {
  if (typeof window === 'undefined') return;
  if (isLoaded) return;
  
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      transactions = parsed.map((t: any) => ({
        ...t,
        transactionDate: new Date(t.transactionDate),
        importedAt: new Date(t.importedAt),
      }));
    }
    
    const batchesStored = localStorage.getItem(BATCH_STORAGE_KEY);
    if (batchesStored) {
      importBatches = JSON.parse(batchesStored).map((b: any) => ({
        ...b,
        importedAt: new Date(b.importedAt),
      }));
    }
    
    isLoaded = true;
    console.log(`Loaded ${transactions.length} procurement transactions`);
  } catch (error) {
    console.error('Failed to load procurement history:', error);
    transactions = [];
    isLoaded = true;
  }
}

/**
 * Save procurement history to localStorage
 */
function saveProcurementHistory(): void {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    localStorage.setItem(BATCH_STORAGE_KEY, JSON.stringify(importBatches));
  } catch (error) {
    console.error('Failed to save procurement history:', error);
  }
}

// ============================================
// READ OPERATIONS (Agent uses these)
// ============================================

/**
 * Get all transactions (READ ONLY)
 */
export function getAllTransactions(): readonly ProcurementTransaction[] {
  loadProcurementHistory();
  return Object.freeze([...transactions]);
}

/**
 * Query transactions with filters
 */
export function queryTransactions(filters: {
  startDate?: Date;
  endDate?: Date;
  channels?: ProcurementChannel[];
  categories?: string[];
  regions?: string[];
  suppliers?: string[];
  regimes?: string[];
}): readonly ProcurementTransaction[] {
  loadProcurementHistory();
  
  let filtered = [...transactions];
  
  if (filters.startDate) {
    filtered = filtered.filter(t => t.transactionDate >= filters.startDate!);
  }
  
  if (filters.endDate) {
    filtered = filtered.filter(t => t.transactionDate <= filters.endDate!);
  }
  
  if (filters.channels?.length) {
    filtered = filtered.filter(t => filters.channels!.includes(t.channel));
  }
  
  if (filters.categories?.length) {
    filtered = filtered.filter(t => 
      filters.categories!.some(c => 
        t.category.toLowerCase().includes(c.toLowerCase())
      )
    );
  }
  
  if (filters.regions?.length) {
    filtered = filtered.filter(t => 
      t.region && filters.regions!.includes(t.region)
    );
  }
  
  if (filters.suppliers?.length) {
    filtered = filtered.filter(t => 
      (t.supplierId && filters.suppliers!.includes(t.supplierId)) ||
      (t.supplierName && filters.suppliers!.includes(t.supplierName))
    );
  }
  
  if (filters.regimes?.length) {
    filtered = filtered.filter(t => 
      t.marketRegime && filters.regimes!.includes(t.marketRegime)
    );
  }
  
  return Object.freeze(filtered);
}

/**
 * Get transaction count
 */
export function getTransactionCount(): number {
  loadProcurementHistory();
  return transactions.length;
}

/**
 * Get date range of transactions
 */
export function getDateRange(): { earliest: Date | null; latest: Date | null } {
  loadProcurementHistory();
  
  if (transactions.length === 0) {
    return { earliest: null, latest: null };
  }
  
  const dates = transactions.map(t => t.transactionDate.getTime());
  return {
    earliest: new Date(Math.min(...dates)),
    latest: new Date(Math.max(...dates)),
  };
}

/**
 * Get unique values for a field
 */
export function getUniqueValues(field: keyof ProcurementTransaction): string[] {
  loadProcurementHistory();
  
  const values = new Set<string>();
  transactions.forEach(t => {
    const value = t[field];
    if (value !== undefined && value !== null) {
      values.add(String(value));
    }
  });
  
  return Array.from(values).sort();
}

/**
 * Get import batches
 */
export function getImportBatches(): readonly ImportBatch[] {
  loadProcurementHistory();
  return Object.freeze([...importBatches]);
}

// ============================================
// WRITE OPERATIONS (APPEND ONLY)
// ============================================

/**
 * Import transactions from CSV
 * This is APPEND ONLY - existing data is never modified
 */
export function importTransactionsFromCSV(
  csvData: Record<string, string>[],
  columnMapping: Record<string, string>,
  filename: string
): ImportBatch {
  loadProcurementHistory();
  
  const batchId = generateId();
  const errors: string[] = [];
  const newTransactions: ProcurementTransaction[] = [];
  
  csvData.forEach((row, index) => {
    try {
      const transaction = parseCSVRow(row, columnMapping, batchId, index + 2);
      if (transaction) {
        newTransactions.push(transaction);
      }
    } catch (error) {
      errors.push(`Row ${index + 2}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  });
  
  // Append new transactions (NEVER modify existing)
  transactions = [...transactions, ...newTransactions];
  
  // Record import batch
  const batch: ImportBatch = {
    id: batchId,
    filename,
    rowsImported: newTransactions.length,
    rowsFailed: errors.length,
    status: errors.length === 0 ? 'completed' : newTransactions.length > 0 ? 'partial' : 'failed',
    errors: errors.slice(0, 20), // Limit error log
    importedAt: new Date(),
  };
  
  importBatches = [...importBatches, batch];
  
  saveProcurementHistory();
  
  console.log(`Imported ${newTransactions.length} transactions, ${errors.length} errors`);
  
  return batch;
}

/**
 * Parse a single CSV row into a transaction
 */
function parseCSVRow(
  row: Record<string, string>,
  mapping: Record<string, string>,
  batchId: string,
  rowNumber: number
): ProcurementTransaction | null {
  // Get mapped value
  const get = (field: string): string | undefined => {
    const csvColumn = mapping[field];
    return csvColumn ? row[csvColumn]?.trim() : undefined;
  };
  
  // Required fields
  const transactionDateStr = get('transactionDate');
  const channel = get('channel') as ProcurementChannel;
  const category = get('category');
  const unitPriceStr = get('unitPrice');
  const priceUnit = (get('priceUnit') || 'ckg_dw') as PriceUnit;
  const volumeStr = get('volume');
  const volumeUnit = (get('volumeUnit') || 'head') as VolumeUnit;
  
  // Validate required fields
  if (!transactionDateStr) throw new Error('Missing transaction date');
  if (!channel) throw new Error('Missing channel');
  if (!category) throw new Error('Missing category');
  if (!unitPriceStr) throw new Error('Missing unit price');
  if (!volumeStr) throw new Error('Missing volume');
  
  // Parse date
  let transactionDate: Date;
  try {
    // Try common formats
    if (transactionDateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
      transactionDate = parse(transactionDateStr, 'yyyy-MM-dd', new Date());
    } else if (transactionDateStr.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
      transactionDate = parse(transactionDateStr, 'dd/MM/yyyy', new Date());
    } else if (transactionDateStr.match(/^\d{1,2}\/\d{1,2}\/\d{2,4}$/)) {
      transactionDate = parse(transactionDateStr, 'd/M/yyyy', new Date());
    } else {
      transactionDate = new Date(transactionDateStr);
    }
    
    if (isNaN(transactionDate.getTime())) {
      throw new Error('Invalid date');
    }
  } catch {
    throw new Error(`Invalid date format: ${transactionDateStr}`);
  }
  
  // Parse numbers
  const unitPrice = parseFloat(unitPriceStr);
  const volume = parseFloat(volumeStr);
  
  if (isNaN(unitPrice)) throw new Error(`Invalid unit price: ${unitPriceStr}`);
  if (isNaN(volume)) throw new Error(`Invalid volume: ${volumeStr}`);
  
  // Optional fields
  const marketIndicatorStr = get('marketIndicator');
  const qualityScoreStr = get('qualityScore');
  const deliveryVarianceStr = get('deliveryVariance');
  const volumeVarianceStr = get('volumeVariance');
  
  // Calculate derived fields
  const yearMonth = `${transactionDate.getFullYear()}-${String(transactionDate.getMonth() + 1).padStart(2, '0')}`;
  const weekNumber = getISOWeek(transactionDate);
  
  return {
    id: generateId(),
    transactionDate,
    weekNumber,
    yearMonth,
    
    supplierId: get('supplierId'),
    supplierName: get('supplierName'),
    supplierGroup: get('supplierGroup'),
    supplierType: (get('supplierType') as SupplierType) || undefined,
    
    channel: validateChannel(channel),
    subChannel: get('subChannel'),
    contractRef: get('contractRef'),
    
    category: category.toLowerCase(),
    productClass: get('productClass'),
    specification: get('specification'),
    
    region: get('region')?.toUpperCase(),
    plant: get('plant'),
    originRegion: get('originRegion'),
    
    unitPrice,
    priceUnit: validatePriceUnit(priceUnit),
    volume,
    volumeUnit: validateVolumeUnit(volumeUnit),
    totalValue: unitPrice * volume,
    
    marketIndicator: marketIndicatorStr ? parseFloat(marketIndicatorStr) : undefined,
    indicatorName: get('indicatorName'),
    marketRegime: get('marketRegime'),
    
    qualityScore: qualityScoreStr ? parseFloat(qualityScoreStr) : undefined,
    deliveryVariance: deliveryVarianceStr ? parseInt(deliveryVarianceStr) : undefined,
    volumeVariance: volumeVarianceStr ? parseFloat(volumeVarianceStr) : undefined,
    executionNotes: get('executionNotes'),
    
    dataSource: 'csv_upload',
    importedAt: new Date(),
    importBatchId: batchId,
    confidence: 70, // Default confidence for CSV imports
  };
}

/**
 * Add a single transaction manually
 */
export function addTransaction(
  transaction: Omit<ProcurementTransaction, 'id' | 'importedAt' | 'dataSource'>
): ProcurementTransaction {
  loadProcurementHistory();
  
  const newTransaction: ProcurementTransaction = {
    ...transaction,
    id: generateId(),
    dataSource: 'manual_entry',
    importedAt: new Date(),
  };
  
  transactions = [...transactions, newTransaction];
  saveProcurementHistory();
  
  return newTransaction;
}

// ============================================
// VALIDATION HELPERS
// ============================================

function validateChannel(channel: string): ProcurementChannel {
  const valid: ProcurementChannel[] = [
    'grid', 'direct', 'saleyard', 'wholesale', 
    'contract', 'spot', 'transfer', 'import', 'other'
  ];
  const normalized = channel.toLowerCase();
  return valid.includes(normalized as ProcurementChannel) 
    ? (normalized as ProcurementChannel) 
    : 'other';
}

function validatePriceUnit(unit: string): PriceUnit {
  const valid: PriceUnit[] = [
    'ckg_dw', 'ckg_lw', 'dkg_dw', 'dkg_lw', 
    'per_head', 'per_carton', 'per_unit', 'other'
  ];
  return valid.includes(unit as PriceUnit) ? (unit as PriceUnit) : 'other';
}

function validateVolumeUnit(unit: string): VolumeUnit {
  const valid: VolumeUnit[] = ['head', 'kg', 'tonnes', 'cartons', 'units', 'other'];
  return valid.includes(unit as VolumeUnit) ? (unit as VolumeUnit) : 'other';
}

function getISOWeek(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

// ============================================
// DATA QUALITY ASSESSMENT
// ============================================

/**
 * Assess data quality for agent insights
 */
export function assessDataQuality(): {
  overall: number;
  transactionCount: number;
  dateSpan: number;
  completeness: number;
  issues: string[];
} {
  loadProcurementHistory();
  
  const issues: string[] = [];
  
  if (transactions.length === 0) {
    return {
      overall: 0,
      transactionCount: 0,
      dateSpan: 0,
      completeness: 0,
      issues: ['No procurement history data available'],
    };
  }
  
  // Transaction count score
  const countScore = Math.min(100, (transactions.length / 100) * 100);
  
  // Date span score (want at least 6 months)
  const dateRange = getDateRange();
  const dateSpanMonths = dateRange.earliest && dateRange.latest
    ? (dateRange.latest.getTime() - dateRange.earliest.getTime()) / (30 * 24 * 60 * 60 * 1000)
    : 0;
  const dateSpanScore = Math.min(100, (dateSpanMonths / 6) * 100);
  
  // Completeness score
  let completenessSum = 0;
  transactions.forEach(t => {
    let fieldCount = 0;
    let filledCount = 0;
    
    // Check optional but valuable fields
    const optionalFields = [
      t.supplierName, t.supplierType, t.region, 
      t.marketIndicator, t.qualityScore
    ];
    
    optionalFields.forEach(f => {
      fieldCount++;
      if (f !== undefined && f !== null && f !== '') {
        filledCount++;
      }
    });
    
    completenessSum += (filledCount / fieldCount) * 100;
  });
  const completenessScore = completenessSum / transactions.length;
  
  // Issues
  if (transactions.length < 50) {
    issues.push('Limited transaction history (less than 50 records)');
  }
  if (dateSpanMonths < 3) {
    issues.push('Short time span (less than 3 months of data)');
  }
  if (completenessScore < 50) {
    issues.push('Many optional fields are empty - richer data improves insights');
  }
  
  const supplierCount = new Set(transactions.map(t => t.supplierId || t.supplierName)).size;
  if (supplierCount < 3) {
    issues.push('Limited supplier diversity in data');
  }
  
  const channelCount = new Set(transactions.map(t => t.channel)).size;
  if (channelCount < 2) {
    issues.push('Limited channel diversity - only one procurement channel used');
  }
  
  // Overall score
  const overall = Math.round((countScore + dateSpanScore + completenessScore) / 3);
  
  return {
    overall,
    transactionCount: transactions.length,
    dateSpan: Math.round(dateSpanMonths),
    completeness: Math.round(completenessScore),
    issues,
  };
}

/**
 * Clear all data (for testing/reset only)
 */
export function clearAllData(): void {
  if (typeof window === 'undefined') return;
  
  transactions = [];
  importBatches = [];
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(BATCH_STORAGE_KEY);
  
  console.log('Procurement history cleared');
}
