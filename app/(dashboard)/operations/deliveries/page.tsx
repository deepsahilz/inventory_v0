import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { OperationsList } from '@/components/operations/operations-list'

async function getDeliveries() {
  const supabase = await createClient()
  
  const { data } = await supabase
    .from('stock_operations')
    .select(`
      *,
      source_location:locations!stock_operations_source_location_id_fkey (
        name,
        warehouse:warehouses (name)
      ),
      lines:operation_lines (id)
    `)
    .eq('operation_type', 'delivery')
    .order('created_at', { ascending: false })

  return data || []
}

export default async function DeliveriesPage() {
  const deliveries = await getDeliveries()

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Deliveries</h1>
          <p className="text-muted-foreground">Outgoing inventory to customers</p>
        </div>
        <Button asChild>
          <Link href="/operations/deliveries/new">
            <Plus className="mr-2 h-4 w-4" />
            New Delivery
          </Link>
        </Button>
      </div>

      <OperationsList operations={deliveries} operationType="delivery" />
    </div>
  )
}
