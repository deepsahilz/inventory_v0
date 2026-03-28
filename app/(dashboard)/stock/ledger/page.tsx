import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Empty } from '@/components/ui/empty'
import { History, ArrowUp, ArrowDown } from 'lucide-react'
import { format } from 'date-fns'
import { LedgerFilters } from '@/components/stock/ledger-filters'

interface LedgerPageProps {
  searchParams: Promise<{
    product?: string
    warehouse?: string
    from?: string
    to?: string
  }>
}

async function getLedgerEntries(filters: {
  product?: string
  warehouse?: string
  from?: string
  to?: string
}) {
  const supabase = await createClient()
  
  let query = supabase
    .from('stock_ledger')
    .select(`
      *,
      product:products (id, name, sku),
      location:locations (
        id,
        name,
        warehouse:warehouses (id, name)
      )
    `)
    .order('created_at', { ascending: false })
    .limit(100)

  if (filters.product) {
    query = query.eq('product_id', filters.product)
  }

  if (filters.from) {
    query = query.gte('created_at', filters.from)
  }

  if (filters.to) {
    query = query.lte('created_at', filters.to)
  }

  const { data } = await query

  // Filter by warehouse if specified (needs to be done client-side due to nested relation)
  let entries = data || []
  if (filters.warehouse) {
    entries = entries.filter((entry) => entry.location?.warehouse?.id === filters.warehouse)
  }

  return entries
}

async function getFiltersData() {
  const supabase = await createClient()
  
  const [productsResult, warehousesResult] = await Promise.all([
    supabase.from('products').select('id, name').eq('is_active', true).order('name'),
    supabase.from('warehouses').select('id, name').eq('is_active', true).order('name'),
  ])

  return {
    products: productsResult.data || [],
    warehouses: warehousesResult.data || [],
  }
}

const movementColors: Record<string, string> = {
  receipt: 'bg-green-100 text-green-800',
  delivery: 'bg-blue-100 text-blue-800',
  transfer: 'bg-amber-100 text-amber-800',
  adjustment: 'bg-purple-100 text-purple-800',
}

export default async function StockLedgerPage({ searchParams }: LedgerPageProps) {
  const params = await searchParams
  const [entries, filtersData] = await Promise.all([
    getLedgerEntries(params),
    getFiltersData(),
  ])

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Stock Ledger</h1>
        <p className="text-muted-foreground">Complete audit trail of all inventory movements</p>
      </div>

      <LedgerFilters
        products={filtersData.products}
        warehouses={filtersData.warehouses}
      />

      <Card>
        <CardHeader>
          <CardTitle>Movement History</CardTitle>
          <CardDescription>Recent stock changes across all locations</CardDescription>
        </CardHeader>
        <CardContent>
          {entries.length === 0 ? (
            <Empty>
              <Empty.Icon icon={History} />
              <Empty.Title>No movements found</Empty.Title>
              <Empty.Description>
                Stock movements will appear here after operations are completed.
              </Empty.Description>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Change</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead>Reference</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(entry.created_at), 'MMM d, HH:mm')}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{entry.product?.name}</div>
                      <div className="text-xs text-muted-foreground font-mono">
                        {entry.product?.sku}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>{entry.location?.warehouse?.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {entry.location?.name}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={movementColors[entry.movement_type] || ''}>
                        {entry.movement_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <span className={`flex items-center justify-end gap-1 ${
                        entry.quantity_change > 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {entry.quantity_change > 0 ? (
                          <ArrowUp className="h-3 w-3" />
                        ) : (
                          <ArrowDown className="h-3 w-3" />
                        )}
                        {Math.abs(entry.quantity_change)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {entry.quantity_after}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {entry.reference || '-'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
