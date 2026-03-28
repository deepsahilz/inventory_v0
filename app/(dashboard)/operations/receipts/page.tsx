import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { OperationsList } from '@/components/operations/operations-list'

async function getReceipts() {
  const supabase = await createClient()
  
  const { data } = await supabase
    .from('stock_operations')
    .select(`
      *,
      destination_location:locations!stock_operations_destination_location_id_fkey (
        name,
        warehouse:warehouses (name)
      ),
      lines:operation_lines (id)
    `)
    .eq('operation_type', 'receipt')
    .order('created_at', { ascending: false })

  return data || []
}

export default async function ReceiptsPage() {
  const receipts = await getReceipts()

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Receipts</h1>
          <p className="text-muted-foreground">Incoming inventory from suppliers</p>
        </div>
        <Button asChild>
          <Link href="/operations/receipts/new">
            <Plus className="mr-2 h-4 w-4" />
            New Receipt
          </Link>
        </Button>
      </div>

      <OperationsList operations={receipts} operationType="receipt" />
    </div>
  )
}
