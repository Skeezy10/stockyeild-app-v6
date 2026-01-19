'use client';

import { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { REGIONS, CATEGORIES } from '@/lib/constants';
import { Region, Category } from '@/lib/types';
import { 
  Upload, 
  FileSpreadsheet, 
  CheckCircle, 
  AlertCircle,
  Info,
  Download
} from 'lucide-react';
import Papa from 'papaparse';

interface GridUploaderProps {
  onUpload: (data: UploadResult) => void;
}

interface UploadResult {
  type: 'grid' | 'saleyard';
  rows: Record<string, unknown>[];
  category: Category;
  region: Region;
}

export function GridUploader({ onUpload }: GridUploaderProps) {
  const [uploadType, setUploadType] = useState<'grid' | 'saleyard'>('grid');
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<Record<string, unknown>[] | null>(null);
  const [columns, setColumns] = useState<string[]>([]);
  const [mappings, setMappings] = useState<Record<string, string>>({});
  const [category, setCategory] = useState<Category>('cattle');
  const [region, setRegion] = useState<Region>('NSW');
  const [errors, setErrors] = useState<string[]>([]);
  const [success, setSuccess] = useState(false);
  
  // Required fields for each upload type
  const requiredFields = {
    grid: ['grade', 'price'],
    saleyard: ['date', 'avg_price'],
  };
  
  // Available target fields for mapping
  const targetFields = {
    grid: ['grade', 'price', 'weight_min', 'weight_max', 'conditions'],
    saleyard: ['date', 'avg_price', 'saleyard_name', 'head_count', 'top_price', 'low_price'],
  };
  
  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    
    setFile(selectedFile);
    setErrors([]);
    setSuccess(false);
    
    // Parse CSV
    Papa.parse(selectedFile, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const data = results.data as Record<string, unknown>[];
        const cols = results.meta.fields ?? [];
        
        setParsedData(data);
        setColumns(cols);
        
        // Auto-map columns if names match
        const autoMappings: Record<string, string> = {};
        cols.forEach((col) => {
          const normalized = col.toLowerCase().replace(/\s+/g, '_');
          const fields = targetFields[uploadType];
          
          // Check for exact match
          if (fields.includes(normalized)) {
            autoMappings[col] = normalized;
          }
          // Check for common variants
          else if (normalized.includes('price') && !autoMappings['price']) {
            autoMappings[col] = uploadType === 'grid' ? 'price' : 'avg_price';
          }
          else if (normalized.includes('grade') || normalized.includes('class')) {
            autoMappings[col] = 'grade';
          }
          else if (normalized.includes('date')) {
            autoMappings[col] = 'date';
          }
        });
        
        setMappings(autoMappings);
      },
      error: (error) => {
        setErrors([`Failed to parse CSV: ${error.message}`]);
      }
    });
  }, [uploadType]);
  
  const handleMappingChange = (sourceColumn: string, targetField: string) => {
    setMappings(prev => ({
      ...prev,
      [sourceColumn]: targetField === 'ignore' ? '' : targetField,
    }));
  };
  
  const validateAndSubmit = () => {
    const newErrors: string[] = [];
    
    // Check required fields are mapped
    const mappedFields = Object.values(mappings).filter(Boolean);
    const required = requiredFields[uploadType];
    
    for (const field of required) {
      if (!mappedFields.includes(field)) {
        newErrors.push(`Required field "${field}" is not mapped to any column`);
      }
    }
    
    if (newErrors.length > 0) {
      setErrors(newErrors);
      return;
    }
    
    // Transform data according to mappings
    const transformedData = parsedData!.map(row => {
      const transformed: Record<string, unknown> = {};
      for (const [sourceCol, targetField] of Object.entries(mappings)) {
        if (targetField) {
          transformed[targetField] = row[sourceCol];
        }
      }
      return transformed;
    });
    
    // Call onUpload
    onUpload({
      type: uploadType,
      rows: transformedData,
      category,
      region,
    });
    
    setSuccess(true);
    setErrors([]);
  };
  
  const downloadTemplate = (type: 'grid' | 'saleyard') => {
    const templates = {
      grid: 'grade,price,weight_min,weight_max,conditions\nPR,720,200,300,Standard\nYG,680,280,340,Young cattle\nMSA,750,300,380,MSA graded',
      saleyard: 'date,region,saleyard_name,category,avg_price,head_count,top_price,low_price\n2024-01-15,NSW,Dubbo,cattle,650,1200,720,580\n2024-01-15,VIC,Ballarat,cattle,665,800,710,600',
    };
    
    const blob = new Blob([templates[type]], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}_template.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Upload className="h-5 w-5" />
          <span>Upload Price Data</span>
        </CardTitle>
        <CardDescription>
          Upload a CSV file with grid or saleyard prices. We&apos;ll help you map the columns.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Step 1: Select upload type */}
        <div className="space-y-3">
          <Label className="text-base font-semibold">Step 1: What are you uploading?</Label>
          <div className="flex space-x-4">
            <Button
              variant={uploadType === 'grid' ? 'default' : 'outline'}
              onClick={() => setUploadType('grid')}
              className="flex-1"
            >
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              Processor Grid
            </Button>
            <Button
              variant={uploadType === 'saleyard' ? 'default' : 'outline'}
              onClick={() => setUploadType('saleyard')}
              className="flex-1"
            >
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              Saleyard Prices
            </Button>
          </div>
          <Button 
            variant="link" 
            size="sm" 
            onClick={() => downloadTemplate(uploadType)}
            className="text-xs"
          >
            <Download className="h-3 w-3 mr-1" />
            Download {uploadType} template
          </Button>
        </div>
        
        {/* Step 2: Category and Region */}
        <div className="space-y-3">
          <Label className="text-base font-semibold">Step 2: Category & Region</Label>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as Category)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat} className="capitalize">
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Region</Label>
              <Select value={region} onValueChange={(v) => setRegion(v as Region)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REGIONS.map((reg) => (
                    <SelectItem key={reg} value={reg}>
                      {reg}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        
        {/* Step 3: Upload file */}
        <div className="space-y-3">
          <Label className="text-base font-semibold">Step 3: Select CSV file</Label>
          <div className="border-2 border-dashed rounded-lg p-6 text-center">
            <Input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="max-w-xs mx-auto"
            />
            <p className="text-xs text-muted-foreground mt-2">
              CSV files only. First row should be column headers.
            </p>
          </div>
        </div>
        
        {/* Step 4: Map columns */}
        {parsedData && columns.length > 0 && (
          <div className="space-y-3">
            <Label className="text-base font-semibold">Step 4: Map your columns</Label>
            <Alert variant="info">
              <Info className="h-4 w-4" />
              <AlertTitle>Column Mapping</AlertTitle>
              <AlertDescription>
                Match each column in your CSV to the correct field. 
                Required fields are marked with *.
              </AlertDescription>
            </Alert>
            
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Your Column</TableHead>
                  <TableHead>Sample Data</TableHead>
                  <TableHead>Maps To</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {columns.map((col) => (
                  <TableRow key={col}>
                    <TableCell className="font-medium">{col}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {String(parsedData[0]?.[col] ?? '').slice(0, 30)}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={mappings[col] || 'ignore'}
                        onValueChange={(v) => handleMappingChange(col, v)}
                      >
                        <SelectTrigger className="w-40">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ignore">— Ignore —</SelectItem>
                          {targetFields[uploadType].map((field) => (
                            <SelectItem key={field} value={field}>
                              {field}
                              {requiredFields[uploadType].includes(field) && ' *'}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            
            <p className="text-xs text-muted-foreground">
              Found {parsedData.length} rows in your file
            </p>
          </div>
        )}
        
        {/* Errors */}
        {errors.length > 0 && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Validation Errors</AlertTitle>
            <AlertDescription>
              <ul className="list-disc list-inside">
                {errors.map((error, i) => (
                  <li key={i}>{error}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}
        
        {/* Success */}
        {success && (
          <Alert variant="success">
            <CheckCircle className="h-4 w-4" />
            <AlertTitle>Upload Successful</AlertTitle>
            <AlertDescription>
              Your data has been processed and added to the system.
            </AlertDescription>
          </Alert>
        )}
        
        {/* Submit button */}
        {parsedData && (
          <Button 
            onClick={validateAndSubmit} 
            className="w-full"
            disabled={success}
          >
            <Upload className="h-4 w-4 mr-2" />
            Process Upload
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
