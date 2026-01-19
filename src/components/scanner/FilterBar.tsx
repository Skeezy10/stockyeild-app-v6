'use client';

import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Region, Category } from '@/lib/types';
import { REGIONS, CATEGORIES, REGION_CONFIG } from '@/lib/constants';
import { X } from 'lucide-react';

interface FilterBarProps {
  categoryFilter: Category | undefined;
  regionFilter: Region | undefined;
  onCategoryChange: (category: Category | undefined) => void;
  onRegionChange: (region: Region | undefined) => void;
}

export function FilterBar({
  categoryFilter,
  regionFilter,
  onCategoryChange,
  onRegionChange,
}: FilterBarProps) {
  const hasFilters = categoryFilter || regionFilter;
  
  const clearFilters = () => {
    onCategoryChange(undefined);
    onRegionChange(undefined);
  };
  
  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Category filter */}
      <div className="flex items-center space-x-2">
        <label className="text-sm text-muted-foreground">Category:</label>
        <Select
          value={categoryFilter ?? 'all'}
          onValueChange={(value) => 
            onCategoryChange(value === 'all' ? undefined : value as Category)
          }
        >
          <SelectTrigger className="w-32">
            <SelectValue placeholder="All" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            {CATEGORIES.map((cat) => (
              <SelectItem key={cat} value={cat} className="capitalize">
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      
      {/* Region filter */}
      <div className="flex items-center space-x-2">
        <label className="text-sm text-muted-foreground">Region:</label>
        <Select
          value={regionFilter ?? 'all'}
          onValueChange={(value) => 
            onRegionChange(value === 'all' ? undefined : value as Region)
          }
        >
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All Regions" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Regions</SelectItem>
            {REGIONS.map((region) => (
              <SelectItem key={region} value={region}>
                {region} - {REGION_CONFIG[region].name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      
      {/* Active filters */}
      {hasFilters && (
        <div className="flex items-center space-x-2 ml-4">
          <span className="text-sm text-muted-foreground">Active:</span>
          {categoryFilter && (
            <Badge variant="secondary" className="capitalize">
              {categoryFilter}
              <button
                onClick={() => onCategoryChange(undefined)}
                className="ml-1 hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {regionFilter && (
            <Badge variant="secondary">
              {regionFilter}
              <button
                onClick={() => onRegionChange(undefined)}
                className="ml-1 hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={clearFilters}
            className="text-xs"
          >
            Clear all
          </Button>
        </div>
      )}
    </div>
  );
}
