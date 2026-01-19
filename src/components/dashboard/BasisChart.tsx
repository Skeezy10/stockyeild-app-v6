'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BasisChartData } from '@/lib/types';
import { CHANNEL_CONFIG } from '@/lib/constants';
import { formatPrice } from '@/lib/utils';
import { 
  AreaChart, 
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Legend
} from 'recharts';

interface BasisChartProps {
  data: BasisChartData[];
  title?: string;
}

export function BasisChart({ data, title = "Basis Spread: Grid vs Market" }: BasisChartProps) {
  return (
    <Card className="col-span-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <p className="text-xs text-muted-foreground">
          Positive = Grid premium (grid is expensive). Negative = Grid discount (grid is cheap).
        </p>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart 
              data={data}
              margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                dataKey="date" 
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis 
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `${value}c`}
                domain={['auto', 'auto']}
              />
              <Tooltip 
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-background border rounded-md shadow-lg p-3">
                        <p className="text-xs text-muted-foreground mb-2">{label}</p>
                        {payload.map((entry, index) => (
                          <div key={index} className="flex items-center justify-between space-x-4 text-sm">
                            <span style={{ color: entry.color }}>
                              {entry.name}:
                            </span>
                            <span className="font-medium">
                              {formatPrice(entry.value as number)}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend 
                verticalAlign="top"
                height={36}
                formatter={(value) => <span className="text-xs">{value}</span>}
              />
              <ReferenceLine y={0} stroke="#6b7280" strokeDasharray="3 3" />
              <Area
                type="monotone"
                dataKey="gridToSaleyard"
                name="Grid vs Saleyard"
                stroke={CHANNEL_CONFIG.saleyard.color}
                fill={CHANNEL_CONFIG.saleyard.color}
                fillOpacity={0.3}
              />
              <Area
                type="monotone"
                dataKey="gridToDirect"
                name="Grid vs Direct"
                stroke={CHANNEL_CONFIG.direct.color}
                fill={CHANNEL_CONFIG.direct.color}
                fillOpacity={0.3}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        
        <div className="mt-4 pt-4 border-t grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Reading the chart:</p>
            <ul className="text-xs text-muted-foreground mt-1 space-y-1">
              <li>• Above 0 = Grid is more expensive than market</li>
              <li>• Below 0 = Grid is cheaper than market</li>
            </ul>
          </div>
          <div>
            <p className="text-muted-foreground">For buyers:</p>
            <ul className="text-xs text-muted-foreground mt-1 space-y-1">
              <li>• <span className="text-green-600">Green zone (below 0)</span> = Grid opportunity</li>
              <li>• <span className="text-red-600">Red zone (above 0)</span> = Consider alternatives</li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
