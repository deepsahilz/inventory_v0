import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Package, AlertTriangle, Clock, Warehouse } from 'lucide-react'
import { DashboardCharts } from '@/components/dashboard/dashboard-charts'
import { RecentOperations } from '@/components/dashboard/recent-operations'
import { LowStockAlerts } from '@/components/dashboard/low-stock-alerts'

async function getDashboardStats() {
  const supabase = await createClient()
  
  // Get total products count
  const { count: totalProducts } = await supabase
    .from('products')
    .select('*', { count: 'exact', head: true })
    .eq('is_active', true)

  // Get total stock quantity
  const { data: stockData } = await supabase
    .from('stock')
    .select('quantity')
  
  const totalStock = stockData?.reduce((sum, item) => sum + item.quantity, 0) || 0

  // Get low stock count (products below min_stock_level)
  const { data: lowStockData } = await supabase
    .from('products')
    .select(`
      id,
      name,
      min_stock_level,
      stock (quantity)
    `)
    .eq('is_active', true)

  const lowStockCount = lowStockData?.filter(product => {
    const totalQty = product.stock?.reduce((sum: number, s: { quantity: number }) => sum + s.quantity, 0) || 0
    return totalQty < (product.min_stock_level || 0)
  }).length || 0

  // Get pending operations count
  const { count: pendingOperations } = await supabase
    .from('stock_operations')
    .select('*', { count: 'exact', head: true })
    .in('status', ['draft', 'confirmed'])

  // Get warehouses count
  const { count: warehousesCount } = await supabase
    .from('warehouses')
    .select('*', { count: 'exact', head: true })
    .eq('is_active', true)

  return {
    totalProducts: totalProducts || 0,
    totalStock,
    lowStockCount,
    pendingOperations: pendingOperations || 0,
    warehousesCount: warehousesCount || 0,
  }
}

async function getStockByWarehouse() {
  const supabase = await createClient()
  
  const { data } = await supabase
    .from('warehouses')
    .select(`
      id,
      name,
      locations (
        stock (
          quantity,
          product_id
        )
      )
    `)
    .eq('is_active', true)

  return data?.map(warehouse => {
    const allStock = warehouse.locations?.flatMap(loc => loc.stock) || []
    const totalQuantity = allStock.reduce((sum, s) => sum + (s?.quantity || 0), 0)
    const uniqueProducts = new Set(allStock.map(s => s?.product_id)).size
    
    return {
      warehouse_id: warehouse.id,
      warehouse_name: warehouse.name,
      total_quantity: totalQuantity,
      product_count: uniqueProducts,
    }
  }) || []
}

async function getRecentOperations() {
  const supabase = await createClient()
  
  const { data } = await supabase
    .from('stock_operations')
    .select(`
      id,
      reference,
      operation_type,
      status,
      created_at,
      source_location:locations!stock_operations_source_location_id_fkey (
        name,
        warehouse:warehouses (name)
      ),
      destination_location:locations!stock_operations_destination_location_id_fkey (
        name,
        warehouse:warehouses (name)
      )
    `)
    .order('created_at', { ascending: false })
    .limit(5)

  return data || []
}

async function getLowStockProducts() {
  const supabase = await createClient()
  
  const { data } = await supabase
    .from('products')
    .select(`
      id,
      name,
      sku,
      min_stock_level,
      stock (quantity)
    `)
    .eq('is_active', true)

  return data?.filter(product => {
    const totalQty = product.stock?.reduce((sum: number, s: { quantity: number }) => sum + s.quantity, 0) || 0
    return totalQty < (product.min_stock_level || 0)
  }).slice(0, 5) || []
}

export default async function DashboardPage() {
  const stats = await getDashboardStats()
  const stockByWarehouse = await getStockByWarehouse()
  const recentOperations = await getRecentOperations()
  const lowStockProducts = await getLowStockProducts()

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your inventory status</p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalProducts}</div>
            <p className="text-xs text-muted-foreground">Active products in catalog</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Stock</CardTitle>
            <Warehouse className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalStock.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Units across {stats.warehousesCount} warehouses</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Alerts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.lowStockCount}</div>
            <p className="text-xs text-muted-foreground">Products below minimum</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pending Operations</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingOperations}</div>
            <p className="text-xs text-muted-foreground">Awaiting completion</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7 mb-6">
        <DashboardCharts stockByWarehouse={stockByWarehouse} />
      </div>

      {/* Bottom Section */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Operations</CardTitle>
            <CardDescription>Latest inventory movements</CardDescription>
          </CardHeader>
          <CardContent>
            <RecentOperations operations={recentOperations} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Low Stock Alerts</CardTitle>
            <CardDescription>Products needing restocking</CardDescription>
          </CardHeader>
          <CardContent>
            <LowStockAlerts products={lowStockProducts} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
