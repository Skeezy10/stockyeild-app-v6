'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SparklineData } from '@/lib/types';
import { formatPrice, formatPercent, cn } from '@/lib/utils';
import { 
  LineChart, 
  Line, 
  ResponsiveContainer,
  Tooltip,
  YAxis
} from 'recharts';

interface PriceSparklineProps {
  title: string;
  data: SparklineData[];
  currentPrice: number;
  priceChange: number;
  unit?: string;
}

export function PriceSparkline({ 
  title, 
  data, 
  currentPrice, 
  priceChange,
  unit = 'c/kg'
}: PriceSparklineProps) {
  // Determine color based on change direction
  // For buyers: down is good (green), up is bad (red)
  const isPositive = priceChange > 0;
  const changeColor = isPositive ? 'text-red-500' : 'text-green-500';
  const lineColor = isPositive ? '#ef4444' : '#22c55e';
  
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-end justify-between mb-2">
          <div>
            <p className="text-2xl font-bold">
              {formatPrice(currentPrice)}
            </p>
            <p className="text-xs text-muted-foreground">{unit}</p>
          </div>
          <div className={cn("text-right", changeColor)}>
            <p className="text-sm font-medium">
              {formatPercent(priceChange)}
            </p>
            <p className="text-xs">7 days</p>
          </div>
        </div>
        
        <div className="h-16">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <YAxis domain={['dataMin - 5', 'dataMax + 5']} hide />
              <Tooltip 
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-background border rounded-md shadow-lg p-2">
                        <p className="text-xs text-muted-foreground">
                          {payload[0].payload.date}
                        </p>
                        <p className="text-sm font-medium">
                          {formatPrice(payload[0].value as number)}
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Line 
                type="monotone" 
                dataKey="value" 
                stroke={lineColor}
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
