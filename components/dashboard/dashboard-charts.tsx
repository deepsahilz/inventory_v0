'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import type { StockByWarehouse } from '@/lib/types/database'

const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)']

interface DashboardChartsProps {
  stockByWarehouse: StockByWarehouse[]
}

export function DashboardCharts({ stockByWarehouse }: DashboardChartsProps) {
  const hasData = stockByWarehouse.length > 0
  const productDistribution = stockByWarehouse.filter((item) => item.product_count > 0)
  const totalProducts = productDistribution.reduce((sum, item) => sum + item.product_count, 0)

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
                    backgroundColor: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: '6px',
                  }}
                />
                <Bar 
                  dataKey="total_quantity" 
                  fill="var(--chart-1)" 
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
          {productDistribution.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={productDistribution}
                  dataKey="product_count"
                  nameKey="warehouse_name"
                  cx="50%"
                  cy="45%"
                  outerRadius={90}
                  label={false}
                  labelLine={false}
                >
                  {productDistribution.map((item, index) => (
                    <Cell key={item.warehouse_id} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: '6px',
                  }}
                  formatter={(value: number, name: string) => [
                    `${value} (${totalProducts > 0 ? ((value / totalProducts) * 100).toFixed(0) : 0}%)`,
                    name,
                  ]}
                />
                <Legend
                  verticalAlign="bottom"
                  formatter={(value, entry) => {
                    const count = (entry.payload as StockByWarehouse | undefined)?.product_count ?? 0
                    const pct = totalProducts > 0 ? ((count / totalProducts) * 100).toFixed(0) : '0'
                    return `${value}: ${pct}%`
                  }}
                  wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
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
