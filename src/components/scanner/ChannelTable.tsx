'use client';

import { useState } from 'react';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ChannelComparison, Region, Category } from '@/lib/types';
import { CHANNEL_CONFIG, REGION_CONFIG } from '@/lib/constants';
import { 
  formatPrice, 
  formatConfidence, 
  getConfidenceColor,
  getSignalColor,
  getSignalText,
  cn
} from '@/lib/utils';
import { 
  ArrowUpDown,
  TrendingDown,
  TrendingUp,
  Minus,
  MapPin,
  Truck
} from 'lucide-react';

interface ChannelTableProps {
  comparisons: ChannelComparison[];
  categoryFilter?: Category;
  regionFilter?: Region;
}

type SortField = 'region' | 'category' | 'savings' | 'grid' | 'saleyard' | 'direct';
type SortDirection = 'asc' | 'desc';

export function ChannelTable({ 
  comparisons, 
  categoryFilter, 
  regionFilter 
}: ChannelTableProps) {
  const [sortField, setSortField] = useState<SortField>('savings');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  
  // Filter comparisons
  let filtered = comparisons;
  if (categoryFilter) {
    filtered = filtered.filter(c => c.category === categoryFilter);
  }
  if (regionFilter) {
    filtered = filtered.filter(c => c.region === regionFilter);
  }
  
  // Sort comparisons
  const sorted = [...filtered].sort((a, b) => {
    let comparison = 0;
    
    switch (sortField) {
      case 'region':
        comparison = a.region.localeCompare(b.region);
        break;
      case 'category':
        comparison = a.category.localeCompare(b.category);
        break;
      case 'savings':
        comparison = (a.recommendation.savingsVsGrid ?? 0) - (b.recommendation.savingsVsGrid ?? 0);
        break;
      case 'grid':
        comparison = (a.grid?.effectivePrice ?? 0) - (b.grid?.effectivePrice ?? 0);
        break;
      case 'saleyard':
        comparison = (a.saleyard?.effectivePrice ?? 0) - (b.saleyard?.effectivePrice ?? 0);
        break;
      case 'direct':
        comparison = (a.direct?.effectivePrice ?? 0) - (b.direct?.effectivePrice ?? 0);
        break;
    }
    
    return sortDirection === 'asc' ? comparison : -comparison;
  });
  
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };
  
  const SortableHeader = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <TableHead 
      className="cursor-pointer hover:bg-muted/50 transition-colors"
      onClick={() => handleSort(field)}
    >
      <div className="flex items-center space-x-1">
        <span>{children}</span>
        <ArrowUpDown className={cn(
          "h-3 w-3",
          sortField === field ? "opacity-100" : "opacity-30"
        )} />
      </div>
    </TableHead>
  );
  
  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <SortableHeader field="region">Region</SortableHeader>
            <SortableHeader field="category">Category</SortableHeader>
            <SortableHeader field="grid">Grid</SortableHeader>
            <SortableHeader field="saleyard">Saleyard</SortableHeader>
            <SortableHeader field="direct">Direct</SortableHeader>
            <TableHead>Basis</TableHead>
            <SortableHeader field="savings">Savings</SortableHeader>
            <TableHead>Signal</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((comparison, index) => {
            const isRemote = REGION_CONFIG[comparison.region].isRemote;
            
            return (
              <TableRow key={`${comparison.region}-${comparison.category}`}>
                {/* Region */}
                <TableCell>
                  <div className="flex items-center space-x-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{comparison.region}</span>
                    {isRemote && (
                      <span title="High freight region">
                        <Truck className="h-3 w-3 text-orange-500" />
                      </span>
                    )}
                  </div>
                </TableCell>
                
                {/* Category */}
                <TableCell>
                  <Badge 
                    variant="outline"
                    className={cn(
                      comparison.category === 'cattle' 
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-violet-50 text-violet-700 border-violet-200'
                    )}
                  >
                    {comparison.category}
                  </Badge>
                </TableCell>
                
                {/* Grid price */}
                <TableCell>
                  {comparison.grid ? (
                    <div>
                      <p className="font-medium" style={{ color: CHANNEL_CONFIG.grid.color }}>
                        {formatPrice(comparison.grid.effectivePrice)}
                      </p>
                      <p className={cn("text-xs", getConfidenceColor(comparison.grid.confidence))}>
                        {formatConfidence(comparison.grid.confidence)}
                      </p>
                    </div>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                
                {/* Saleyard price */}
                <TableCell>
                  {comparison.saleyard ? (
                    <div>
                      <p className="font-medium" style={{ color: CHANNEL_CONFIG.saleyard.color }}>
                        {formatPrice(comparison.saleyard.effectivePrice)}
                      </p>
                      <p className={cn("text-xs", getConfidenceColor(comparison.saleyard.confidence))}>
                        {formatConfidence(comparison.saleyard.confidence)}
                      </p>
                    </div>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                
                {/* Direct price */}
                <TableCell>
                  {comparison.direct ? (
                    <div>
                      <p className="font-medium" style={{ color: CHANNEL_CONFIG.direct.color }}>
                        {formatPrice(comparison.direct.effectivePrice)}
                      </p>
                      <p className={cn("text-xs", getConfidenceColor(comparison.direct.confidence))}>
                        {formatConfidence(comparison.direct.confidence)}
                      </p>
                    </div>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                
                {/* Basis */}
                <TableCell>
                  {comparison.basisGridToSaleyard !== null ? (
                    <div className="flex items-center space-x-1">
                      {comparison.basisGridToSaleyard > 0 ? (
                        <TrendingUp className="h-3 w-3 text-red-500" />
                      ) : comparison.basisGridToSaleyard < 0 ? (
                        <TrendingDown className="h-3 w-3 text-green-500" />
                      ) : (
                        <Minus className="h-3 w-3 text-gray-500" />
                      )}
                      <span className={cn(
                        "text-sm font-medium",
                        comparison.basisGridToSaleyard > 5 && "text-red-600",
                        comparison.basisGridToSaleyard < -5 && "text-green-600"
                      )}>
                        {comparison.basisGridToSaleyard > 0 ? '+' : ''}
                        {formatPrice(comparison.basisGridToSaleyard)}
                      </span>
                    </div>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                
                {/* Savings vs Grid */}
                <TableCell>
                  {comparison.recommendation.savingsVsGrid > 0 ? (
                    <span className="text-green-600 font-medium">
                      {formatPrice(comparison.recommendation.savingsVsGrid)}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                
                {/* Signal */}
                <TableCell>
                  <Badge className={cn("text-xs", getSignalColor(comparison.recommendation.signal))}>
                    {getSignalText(comparison.recommendation.signal)}
                  </Badge>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
