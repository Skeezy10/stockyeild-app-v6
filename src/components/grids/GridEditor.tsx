'use client';

import { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  TableRow,
} from '@/components/ui/table';
import { REGIONS, CATEGORIES } from '@/lib/constants';
import { Region, Category } from '@/lib/types';
import { 
  Plus, 
  Trash2, 
  Save, 
  Edit2, 
  Check, 
  X,
  Download,
  AlertTriangle
} from 'lucide-react';

interface GridEntry {
  id: string;
  grade: string;
  price: number;
  weightMin: number;
  weightMax: number;
  conditions: string;
  isEditing: boolean;
}

interface GridEditorProps {
  onSave?: (grids: GridEntry[], category: Category, region: Region) => void;
}

/**
 * In-App Grid Editor
 * 
 * PRIMARY source of truth for processor grids.
 * CSV upload is now OPTIONAL/FALLBACK only.
 */
export function GridEditor({ onSave }: GridEditorProps) {
  const [category, setCategory] = useState<Category>('cattle');
  const [region, setRegion] = useState<Region>('NSW');
  const [gridName, setGridName] = useState('My Processor Grid');
  const [entries, setEntries] = useState<GridEntry[]>([
    { id: '1', grade: 'Heavy Steer', price: 680, weightMin: 320, weightMax: 380, conditions: 'MSA', isEditing: false },
    { id: '2', grade: 'Medium Steer', price: 700, weightMin: 280, weightMax: 320, conditions: 'MSA', isEditing: false },
    { id: '3', grade: 'Light Steer', price: 720, weightMin: 220, weightMax: 280, conditions: 'MSA', isEditing: false },
  ]);
  const [hasChanges, setHasChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Add new row
  const addEntry = useCallback(() => {
    const newEntry: GridEntry = {
      id: Date.now().toString(),
      grade: '',
      price: 0,
      weightMin: 0,
      weightMax: 0,
      conditions: '',
      isEditing: true,
    };
    setEntries([...entries, newEntry]);
    setHasChanges(true);
  }, [entries]);

  // Delete row
  const deleteEntry = useCallback((id: string) => {
    setEntries(entries.filter(e => e.id !== id));
    setHasChanges(true);
  }, [entries]);

  // Start editing
  const startEdit = useCallback((id: string) => {
    setEntries(entries.map(e => 
      e.id === id ? { ...e, isEditing: true } : e
    ));
  }, [entries]);

  // Cancel edit
  const cancelEdit = useCallback((id: string) => {
    setEntries(entries.map(e => 
      e.id === id ? { ...e, isEditing: false } : e
    ));
  }, [entries]);

  // Update entry
  const updateEntry = useCallback((id: string, field: keyof GridEntry, value: any) => {
    setEntries(entries.map(e => 
      e.id === id ? { ...e, [field]: value } : e
    ));
    setHasChanges(true);
  }, [entries]);

  // Save entry (finish editing)
  const saveEntry = useCallback((id: string) => {
    setEntries(entries.map(e => 
      e.id === id ? { ...e, isEditing: false } : e
    ));
  }, [entries]);

  // Save all
  const saveAll = useCallback(async () => {
    setIsSaving(true);
    
    try {
      // Store in localStorage for persistence
      const gridData = {
        name: gridName,
        category,
        region,
        entries: entries.filter(e => e.grade && e.price > 0),
        updatedAt: new Date().toISOString(),
      };
      
      localStorage.setItem(`grid_${category}_${region}`, JSON.stringify(gridData));
      
      if (onSave) {
        onSave(entries, category, region);
      }
      
      setHasChanges(false);
    } catch (error) {
      console.error('Failed to save grid:', error);
    } finally {
      setIsSaving(false);
    }
  }, [entries, category, region, gridName, onSave]);

  // Load from localStorage
  const loadSaved = useCallback(() => {
    const saved = localStorage.getItem(`grid_${category}_${region}`);
    if (saved) {
      const data = JSON.parse(saved);
      setGridName(data.name || 'My Processor Grid');
      setEntries(data.entries.map((e: any) => ({ ...e, isEditing: false })));
      setHasChanges(false);
    }
  }, [category, region]);

  // Export to CSV
  const exportCSV = useCallback(() => {
    const headers = 'grade,price,weight_min,weight_max,conditions';
    const rows = entries
      .filter(e => e.grade && e.price > 0)
      .map(e => `${e.grade},${e.price},${e.weightMin},${e.weightMax},${e.conditions}`);
    
    const csv = [headers, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${category}_grid_${region}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [entries, category, region]);

  // Calculate grid average
  const avgPrice = entries.filter(e => e.price > 0).length > 0
    ? entries.filter(e => e.price > 0).reduce((sum, e) => sum + e.price, 0) / entries.filter(e => e.price > 0).length
    : 0;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl flex items-center gap-2">
              <Edit2 className="h-5 w-5" />
              Grid Editor
            </CardTitle>
            <p className="text-sm text-gray-500 mt-1">
              Edit your processor pricing grid directly. This is the primary data source.
            </p>
          </div>
          {hasChanges && (
            <Badge variant="warning" className="flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" />
              Unsaved Changes
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Grid Settings */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <Label>Grid Name</Label>
            <Input 
              value={gridName}
              onChange={(e) => { setGridName(e.target.value); setHasChanges(true); }}
              placeholder="e.g. JBS Grid Week 3"
            />
          </div>
          <div>
            <Label>Category</Label>
            <Select value={category} onValueChange={(v) => { setCategory(v as Category); loadSaved(); }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cattle">Cattle</SelectItem>
                <SelectItem value="lamb">Lamb</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Region</Label>
            <Select value={region} onValueChange={(v) => { setRegion(v as Region); loadSaved(); }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REGIONS.map(r => (
                  <SelectItem key={r} value={r}>{r}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Average Price</Label>
            <div className="h-10 flex items-center px-3 bg-gray-100 rounded-md font-mono">
              {avgPrice.toFixed(0)}c/kg
            </div>
          </div>
        </div>

        {/* Grid Table */}
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="w-[200px]">Grade</TableHead>
                <TableHead className="w-[120px]">Price (c/kg)</TableHead>
                <TableHead className="w-[100px]">Min kg</TableHead>
                <TableHead className="w-[100px]">Max kg</TableHead>
                <TableHead>Conditions</TableHead>
                <TableHead className="w-[100px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  {entry.isEditing ? (
                    <>
                      <TableCell>
                        <Input 
                          value={entry.grade}
                          onChange={(e) => updateEntry(entry.id, 'grade', e.target.value)}
                          placeholder="e.g. Heavy Steer"
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          type="number"
                          value={entry.price || ''}
                          onChange={(e) => updateEntry(entry.id, 'price', parseInt(e.target.value) || 0)}
                          placeholder="680"
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          type="number"
                          value={entry.weightMin || ''}
                          onChange={(e) => updateEntry(entry.id, 'weightMin', parseInt(e.target.value) || 0)}
                          placeholder="280"
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          type="number"
                          value={entry.weightMax || ''}
                          onChange={(e) => updateEntry(entry.id, 'weightMax', parseInt(e.target.value) || 0)}
                          placeholder="320"
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          value={entry.conditions}
                          onChange={(e) => updateEntry(entry.id, 'conditions', e.target.value)}
                          placeholder="e.g. MSA, HGP-free"
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button size="sm" variant="ghost" onClick={() => saveEntry(entry.id)}>
                            <Check className="h-4 w-4 text-green-600" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => cancelEdit(entry.id)}>
                            <X className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </TableCell>
                    </>
                  ) : (
                    <>
                      <TableCell className="font-medium">{entry.grade || '—'}</TableCell>
                      <TableCell className="font-mono">{entry.price > 0 ? `${entry.price}c` : '—'}</TableCell>
                      <TableCell>{entry.weightMin || '—'}</TableCell>
                      <TableCell>{entry.weightMax || '—'}</TableCell>
                      <TableCell className="text-gray-500">{entry.conditions || '—'}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button size="sm" variant="ghost" onClick={() => startEdit(entry.id)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => deleteEntry(entry.id)}>
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-2 justify-between">
          <Button variant="outline" onClick={addEntry}>
            <Plus className="h-4 w-4 mr-2" />
            Add Row
          </Button>
          
          <div className="flex gap-2">
            <Button variant="outline" onClick={exportCSV}>
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
            <Button onClick={saveAll} disabled={isSaving || !hasChanges}>
              <Save className="h-4 w-4 mr-2" />
              {isSaving ? 'Saving...' : 'Save Grid'}
            </Button>
          </div>
        </div>

        {/* Help text */}
        <p className="text-xs text-gray-500">
          <strong>Tip:</strong> Prices should be in cents per kg dressed weight (c/kg DW). 
          This grid will be used as the "Grid" channel price for comparisons.
        </p>
      </CardContent>
    </Card>
  );
}
