'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  loadProcurementHistory,
  getAllTransactions,
  getImportBatches,
  importTransactionsFromCSV,
  assessDataQuality,
  getUniqueValues,
  getDateRange,
  ImportBatch,
} from '@/lib/procurement-store';
import { PROCUREMENT_CSV_SCHEMA, SAMPLE_CSV_FORMAT, ProcurementTransaction } from '@/lib/procurement-history';
import {
  Upload,
  FileSpreadsheet,
  CheckCircle,
  AlertTriangle,
  Database,
  Clock,
  HelpCircle,
  Download,
  ChevronDown,
  ChevronUp,
  Info,
  Lightbulb,
  ArrowRight,
  BarChart3
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import Link from 'next/link';
import Papa from 'papaparse';

export default function ProcurementHistoryPage() {
  const [transactions, setTransactions] = useState<readonly ProcurementTransaction[]>([]);
  const [importBatches, setImportBatches] = useState<readonly ImportBatch[]>([]);
  const [dataQuality, setDataQuality] = useState<ReturnType<typeof assessDataQuality> | null>(null);
  const [dateRange, setDateRange] = useState<{ earliest: Date | null; latest: Date | null }>({ earliest: null, latest: null });
  
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<ImportBatch | null>(null);
  const [showMapping, setShowMapping] = useState(false);
  const [csvColumns, setCsvColumns] = useState<string[]>([]);
  const [csvData, setCsvData] = useState<Record<string, string>[]>([]);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [showSchema, setShowSchema] = useState(false);
  
  // Load data on mount
  useEffect(() => {
    loadProcurementHistory();
    refreshData();
  }, []);
  
  const refreshData = () => {
    setTransactions(getAllTransactions());
    setImportBatches(getImportBatches());
    setDataQuality(assessDataQuality());
    setDateRange(getDateRange());
  };
  
  // Handle file upload
  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const data = results.data as Record<string, string>[];
        const columns = results.meta.fields || [];
        
        setCsvData(data);
        setCsvColumns(columns);
        setShowMapping(true);
        
        // Auto-map columns where names match
        const autoMapping: Record<string, string> = {};
        PROCUREMENT_CSV_SCHEMA.required.forEach(field => {
          const match = columns.find(col => 
            col.toLowerCase().replace(/[_\s]/g, '') === 
            field.field.toLowerCase().replace(/[_\s]/g, '')
          );
          if (match) {
            autoMapping[field.field] = match;
          }
        });
        PROCUREMENT_CSV_SCHEMA.optional.forEach(field => {
          const match = columns.find(col => 
            col.toLowerCase().replace(/[_\s]/g, '') === 
            field.field.toLowerCase().replace(/[_\s]/g, '')
          );
          if (match) {
            autoMapping[field.field] = match;
          }
        });
        setColumnMapping(autoMapping);
      },
      error: (error) => {
        alert(`Error parsing CSV: ${error.message}`);
      }
    });
  }, []);
  
  // Process import
  const handleImport = useCallback(() => {
    // Validate required mappings
    const missingRequired = PROCUREMENT_CSV_SCHEMA.required.filter(
      field => !columnMapping[field.field]
    );
    
    if (missingRequired.length > 0) {
      alert(`Missing required mappings: ${missingRequired.map(f => f.field).join(', ')}`);
      return;
    }
    
    setIsUploading(true);
    
    try {
      const result = importTransactionsFromCSV(
        csvData,
        columnMapping,
        'manual_upload.csv'
      );
      
      setUploadResult(result);
      setShowMapping(false);
      setCsvData([]);
      setCsvColumns([]);
      setColumnMapping({});
      refreshData();
    } catch (error) {
      alert(`Import failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsUploading(false);
    }
  }, [csvData, columnMapping]);
  
  // Download sample CSV
  const downloadSampleCSV = () => {
    const blob = new Blob([SAMPLE_CSV_FORMAT], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'procurement_history_template.csv';
    a.click();
  };
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                <Database className="h-7 w-7" />
                Procurement History
              </h1>
              <p className="text-gray-600 mt-1">
                Historical transaction data for AI pattern analysis
              </p>
            </div>
            <Link
              href="/intelligence"
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Lightbulb className="h-4 w-4" />
              View Insights
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
      
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Data Quality Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Transactions</p>
                  <p className="text-3xl font-bold">{transactions.length.toLocaleString()}</p>
                </div>
                <FileSpreadsheet className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Date Span</p>
                  <p className="text-3xl font-bold">{dataQuality?.dateSpan || 0} mo</p>
                </div>
                <Clock className="h-8 w-8 text-green-500" />
              </div>
              {dateRange.earliest && dateRange.latest && (
                <p className="text-xs text-gray-400 mt-2">
                  {format(dateRange.earliest, 'MMM yyyy')} - {format(dateRange.latest, 'MMM yyyy')}
                </p>
              )}
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Data Quality</p>
                  <p className="text-3xl font-bold">{dataQuality?.overall || 0}%</p>
                </div>
                <BarChart3 className={`h-8 w-8 ${
                  (dataQuality?.overall || 0) >= 70 ? 'text-green-500' :
                  (dataQuality?.overall || 0) >= 40 ? 'text-amber-500' :
                  'text-red-500'
                }`} />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Unique Suppliers</p>
                  <p className="text-3xl font-bold">
                    {getUniqueValues('supplierName').length || getUniqueValues('supplierId').length}
                  </p>
                </div>
                <Database className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Data Quality Issues */}
        {dataQuality?.issues && dataQuality.issues.length > 0 && (
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="pt-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
                <div>
                  <p className="font-medium text-amber-800">Data Quality Notes</p>
                  <ul className="mt-2 space-y-1">
                    {dataQuality.issues.map((issue, i) => (
                      <li key={i} className="text-sm text-amber-700">• {issue}</li>
                    ))}
                  </ul>
                  <p className="text-xs text-amber-600 mt-2">
                    Better data quality enables more confident insights from the AI agent.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
        
        {/* Upload Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Upload Procurement History
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Upload result */}
            {uploadResult && (
              <div className={`p-4 rounded-lg ${
                uploadResult.status === 'completed' ? 'bg-green-50 border border-green-200' :
                uploadResult.status === 'partial' ? 'bg-amber-50 border border-amber-200' :
                'bg-red-50 border border-red-200'
              }`}>
                <div className="flex items-center gap-2">
                  {uploadResult.status === 'completed' ? (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 text-amber-600" />
                  )}
                  <div>
                    <p className="font-medium">
                      {uploadResult.rowsImported} transactions imported
                      {uploadResult.rowsFailed > 0 && `, ${uploadResult.rowsFailed} failed`}
                    </p>
                    {uploadResult.errors.length > 0 && (
                      <div className="mt-2 text-sm text-red-700">
                        {uploadResult.errors.slice(0, 5).map((e, i) => (
                          <p key={i}>• {e}</p>
                        ))}
                        {uploadResult.errors.length > 5 && (
                          <p>... and {uploadResult.errors.length - 5} more errors</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
            
            {/* Column mapping UI */}
            {showMapping ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="font-medium">Map your CSV columns to fields</p>
                  <Badge>{csvData.length} rows detected</Badge>
                </div>
                
                {/* Required fields */}
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">Required Fields</p>
                  <div className="grid grid-cols-2 gap-3">
                    {PROCUREMENT_CSV_SCHEMA.required.map(field => (
                      <div key={field.field} className="flex items-center gap-2">
                        <Label className="w-36 text-sm">{field.field}</Label>
                        <Select
                          value={columnMapping[field.field] || ''}
                          onValueChange={(value) => setColumnMapping(prev => ({
                            ...prev,
                            [field.field]: value
                          }))}
                        >
                          <SelectTrigger className="flex-1">
                            <SelectValue placeholder="Select column" />
                          </SelectTrigger>
                          <SelectContent>
                            {csvColumns.map(col => (
                              <SelectItem key={col} value={col}>{col}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {!columnMapping[field.field] && (
                          <AlertTriangle className="h-4 w-4 text-amber-500" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Optional fields (collapsed) */}
                <div>
                  <button
                    onClick={() => setShowSchema(!showSchema)}
                    className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
                  >
                    {showSchema ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    Optional Fields ({PROCUREMENT_CSV_SCHEMA.optional.length})
                  </button>
                  
                  {showSchema && (
                    <div className="mt-2 grid grid-cols-2 gap-3">
                      {PROCUREMENT_CSV_SCHEMA.optional.map(field => (
                        <div key={field.field} className="flex items-center gap-2">
                          <Label className="w-36 text-sm text-gray-500">{field.field}</Label>
                          <Select
                            value={columnMapping[field.field] || ''}
                            onValueChange={(value) => setColumnMapping(prev => ({
                              ...prev,
                              [field.field]: value
                            }))}
                          >
                            <SelectTrigger className="flex-1">
                              <SelectValue placeholder="(not mapped)" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="">Not mapped</SelectItem>
                              {csvColumns.map(col => (
                                <SelectItem key={col} value={col}>{col}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                
                {/* Actions */}
                <div className="flex gap-3 pt-4">
                  <button
                    onClick={handleImport}
                    disabled={isUploading}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    {isUploading ? 'Importing...' : 'Import Data'}
                  </button>
                  <button
                    onClick={() => {
                      setShowMapping(false);
                      setCsvData([]);
                      setCsvColumns([]);
                    }}
                    className="px-4 py-2 border rounded-lg hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              /* Upload dropzone */
              <div>
                <label className="block">
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 cursor-pointer transition-colors">
                    <Upload className="h-10 w-10 mx-auto text-gray-400 mb-3" />
                    <p className="text-gray-600 font-medium">
                      Drop your CSV file here or click to browse
                    </p>
                    <p className="text-sm text-gray-400 mt-1">
                      Supports CSV files with historical procurement transactions
                    </p>
                  </div>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                
                <div className="mt-4 flex items-center justify-between">
                  <button
                    onClick={downloadSampleCSV}
                    className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
                  >
                    <Download className="h-4 w-4" />
                    Download template CSV
                  </button>
                  <button
                    onClick={() => setShowSchema(!showSchema)}
                    className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
                  >
                    <HelpCircle className="h-4 w-4" />
                    View schema documentation
                  </button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* Schema Documentation */}
        {showSchema && !showMapping && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">CSV Schema Documentation</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <p className="font-medium text-sm mb-2">Required Fields</p>
                  <div className="bg-gray-50 rounded-lg p-3">
                    {PROCUREMENT_CSV_SCHEMA.required.map(field => (
                      <div key={field.field} className="flex justify-between py-1 border-b last:border-0">
                        <code className="text-sm text-blue-700">{field.field}</code>
                        <span className="text-sm text-gray-600">{field.description}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div>
                  <p className="font-medium text-sm mb-2">Optional Fields (improve insight quality)</p>
                  <div className="bg-gray-50 rounded-lg p-3 max-h-64 overflow-y-auto">
                    {PROCUREMENT_CSV_SCHEMA.optional.map(field => (
                      <div key={field.field} className="flex justify-between py-1 border-b last:border-0">
                        <code className="text-sm text-gray-600">{field.field}</code>
                        <span className="text-sm text-gray-500">{field.description}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="p-3 bg-blue-50 rounded-lg">
                  <div className="flex items-start gap-2">
                    <Info className="h-4 w-4 text-blue-600 mt-0.5" />
                    <p className="text-sm text-blue-800">
                      <strong>Data Quality Tip:</strong> The more optional fields you include, 
                      the richer the insights the AI agent can generate. Market indicator data 
                      is particularly valuable for regime analysis.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
        
        {/* Import History */}
        {importBatches.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Import History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {importBatches.slice().reverse().slice(0, 10).map(batch => (
                  <div 
                    key={batch.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${
                        batch.status === 'completed' ? 'bg-green-100' :
                        batch.status === 'partial' ? 'bg-amber-100' :
                        'bg-red-100'
                      }`}>
                        {batch.status === 'completed' ? (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-amber-600" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{batch.filename}</p>
                        <p className="text-xs text-gray-500">
                          {batch.rowsImported} imported
                          {batch.rowsFailed > 0 && `, ${batch.rowsFailed} failed`}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-gray-400">
                      {formatDistanceToNow(batch.importedAt, { addSuffix: true })}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
        
        {/* Help section */}
        <Card className="bg-gray-50">
          <CardContent className="pt-4">
            <div className="flex items-start gap-3">
              <HelpCircle className="h-5 w-5 text-gray-400 mt-0.5" />
              <div className="text-sm text-gray-600 space-y-2">
                <p className="font-medium text-gray-800">About Procurement History</p>
                <p>
                  This data is used by the AI agent to learn your organisation's historical 
                  procurement patterns. The agent analyses this data to identify:
                </p>
                <ul className="list-disc list-inside space-y-1 text-gray-500">
                  <li>Which suppliers have historically been more or less effective</li>
                  <li>Which channels perform better under different market conditions</li>
                  <li>Timing patterns that have correlated with better outcomes</li>
                  <li>High-variance behaviors that may indicate risk</li>
                </ul>
                <p className="pt-2">
                  <strong>Data is append-only</strong> — the agent only reads this data and 
                  never modifies or deletes historical records.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
