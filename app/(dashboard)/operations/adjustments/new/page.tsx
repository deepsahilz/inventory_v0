import { createClient } from '@/lib/supabase/server'
import { OperationForm } from '@/components/operations/operation-form'

async function getData() {
  const supabase = await createClient()
  
  const [productsResult, warehousesResult] = await Promise.all([
    supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('name'),
    supabase
      .from('warehouses')
      .select(`
        *,
        locations (*)
      `)
      .eq('is_active', true)
      .order('name'),
  ])

  return {
    products: productsResult.data || [],
    warehouses: warehousesResult.data || [],
  }
}

export default async function NewAdjustmentPage() {
  const { products, warehouses } = await getData()

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">New Adjustment</h1>
        <p className="text-muted-foreground">Correct inventory discrepancies</p>
      </div>

      <OperationForm
        operationType="adjustment"
        products={products}
        warehouses={warehouses}
      />
    </div>
  )
}
