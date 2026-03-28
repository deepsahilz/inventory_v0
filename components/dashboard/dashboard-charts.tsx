'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import type { StockByWarehouse } from '@/lib/types/database'

const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))']

interface DashboardChartsProps {
  stockByWarehouse: StockByWarehouse[]
}

export function DashboardCharts({ stockByWarehouse }: DashboardChartsProps) {
  const hasData = stockByWarehouse.length > 0

  return (
    <>
      <Card className="col-span-4">
        <CardHeader>
          <CardTitle>Stock by Warehouse</CardTitle>
          <CardDescription>Total units in each warehouse</CardDescription>
        </CardHeader>
        <CardContent>
          {hasData ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stockByWarehouse}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="warehouse_name" 
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis 
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px',
                  }}
                />
                <Bar 
                  dataKey="total_quantity" 
                  fill="hsl(var(--chart-1))" 
                  radius={[4, 4, 0, 0]}
                  name="Total Units"
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[300px] items-center justify-center text-muted-foreground">
              No warehouse data available. Add warehouses and stock to see the chart.
            </div>
          )}
        </CardContent>
      </Card>
      <Card className="col-span-3">
        <CardHeader>
          <CardTitle>Product Distribution</CardTitle>
          <CardDescription>Products per warehouse</CardDescription>
        </CardHeader>
        <CardContent>
          {hasData ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={stockByWarehouse}
                  dataKey="product_count"
                  nameKey="warehouse_name"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={({ warehouse_name, percent }) => 
                    `${warehouse_name}: ${(percent * 100).toFixed(0)}%`
                  }
                  labelLine={false}
                >
                  {stockByWarehouse.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[300px] items-center justify-center text-muted-foreground">
              No product distribution data available.
            </div>
          )}
        </CardContent>
      </Card>
    </>
  )
}
