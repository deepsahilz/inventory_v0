import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { OperationsList } from '@/components/operations/operations-list'

async function getAdjustments() {
  const supabase = await createClient()
  
  const { data } = await supabase
    .from('stock_operations')
    .select(`
      *,
      source_location:locations!stock_operations_source_location_id_fkey (
        name,
        warehouse:warehouses (name)
      ),
      destination_location:locations!stock_operations_destination_location_id_fkey (
        name,
        warehouse:warehouses (name)
      ),
      lines:operation_lines (id)
    `)
    .eq('operation_type', 'adjustment')
    .order('created_at', { ascending: false })

  return data || []
}

export default async function AdjustmentsPage() {
  const adjustments = await getAdjustments()

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Stock Adjustments</h1>
          <p className="text-muted-foreground">Correct inventory discrepancies</p>
        </div>
        <Button asChild>
          <Link href="/operations/adjustments/new">
            <Plus className="mr-2 h-4 w-4" />
            New Adjustment
          </Link>
        </Button>
      </div>

      <OperationsList operations={adjustments} operationType="adjustment" />
    </div>
  )
}
