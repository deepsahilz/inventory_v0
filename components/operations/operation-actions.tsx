'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Spinner } from '@/components/ui/spinner'
import { CheckCircle, XCircle, Play } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { StockOperation, OperationType } from '@/lib/types/database'

interface OperationActionsProps {
  operation: StockOperation
  operationType: OperationType
}

export function OperationActions({ operation, operationType }: OperationActionsProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [confirmDialog, setConfirmDialog] = useState<'confirm' | 'done' | 'cancel' | null>(null)

  const handleAction = async (action: 'confirm' | 'done' | 'cancel') => {
    setIsLoading(true)
    const supabase = createClient()

    try {
      const newStatus = action === 'confirm' ? 'confirmed' : action === 'done' ? 'done' : 'cancelled'
      
      const { error } = await supabase
        .from('stock_operations')
        .update({ 
          status: newStatus,
          completed_date: action === 'done' ? new Date().toISOString() : null,
        })
        .eq('id', operation.id)

      if (error) throw error

      // If marking as done, update stock levels and create ledger entries
      if (action === 'done') {
        await processStockMovement(supabase, operation, operationType)
      }

      router.refresh()
    } catch (err) {
      console.error('Error updating operation:', err)
    } finally {
      setIsLoading(false)
      setConfirmDialog(null)
    }
  }

  const processStockMovement = async (
    supabase: ReturnType<typeof createClient>,
    operation: StockOperation,
    operationType: OperationType
  ) => {
    const { data: { user } } = await supabase.auth.getUser()
    
    // Get operation lines
    const { data: lines } = await supabase
      .from('operation_lines')
      .select('*')
      .eq('operation_id', operation.id)

    if (!lines) return

    for (const line of lines) {
      const quantityToMove = line.quantity_planned

      // Handle source location (decrease stock)
      if (operation.source_location_id && (operationType === 'delivery' || operationType === 'transfer')) {
        // Get or create stock record
        const { data: existingStock } = await supabase
          .from('stock')
          .select('*')
          .eq('product_id', line.product_id)
          .eq('location_id', operation.source_location_id)
          .single()

        if (existingStock) {
          const newQuantity = Math.max(0, existingStock.quantity - quantityToMove)
          
          await supabase
            .from('stock')
            .update({ quantity: newQuantity })
            .eq('id', existingStock.id)

          // Create ledger entry
          await supabase
            .from('stock_ledger')
            .insert({
              product_id: line.product_id,
              location_id: operation.source_location_id,
              operation_id: operation.id,
              quantity_change: -quantityToMove,
              quantity_after: newQuantity,
              movement_type: operationType,
              reference: operation.reference,
              created_by: user?.id,
            })
        }
      }

      // Handle destination location (increase stock)
      if (operation.destination_location_id && (operationType === 'receipt' || operationType === 'transfer' || operationType === 'adjustment')) {
        const { data: existingStock } = await supabase
          .from('stock')
          .select('*')
          .eq('product_id', line.product_id)
          .eq('location_id', operation.destination_location_id)
          .single()

        const newQuantity = (existingStock?.quantity || 0) + quantityToMove

        if (existingStock) {
          await supabase
            .from('stock')
            .update({ quantity: newQuantity })
            .eq('id', existingStock.id)
        } else {
          await supabase
            .from('stock')
            .insert({
              product_id: line.product_id,
              location_id: operation.destination_location_id,
              quantity: quantityToMove,
              reserved_quantity: 0,
            })
        }

        // Create ledger entry
        await supabase
          .from('stock_ledger')
          .insert({
            product_id: line.product_id,
            location_id: operation.destination_location_id,
            operation_id: operation.id,
            quantity_change: quantityToMove,
            quantity_after: newQuantity,
            movement_type: operationType,
            reference: operation.reference,
            created_by: user?.id,
          })
      }

      // Update line quantity_done
      await supabase
        .from('operation_lines')
        .update({ quantity_done: line.quantity_planned })
        .eq('id', line.id)
    }
  }

  if (operation.status === 'done' || operation.status === 'cancelled') {
    return null
  }

  return (
    <>
      <div className="flex gap-2">
        {operation.status === 'draft' && (
          <>
            <Button
              variant="outline"
              onClick={() => setConfirmDialog('confirm')}
              disabled={isLoading}
            >
              {isLoading && <Spinner className="mr-2" />}
              <Play className="mr-2 h-4 w-4" />
              Confirm
            </Button>
            <Button
              variant="outline"
              className="text-destructive"
              onClick={() => setConfirmDialog('cancel')}
              disabled={isLoading}
            >
              <XCircle className="mr-2 h-4 w-4" />
              Cancel
            </Button>
          </>
        )}
        {operation.status === 'confirmed' && (
          <Button
            onClick={() => setConfirmDialog('done')}
            disabled={isLoading}
          >
            {isLoading && <Spinner className="mr-2" />}
            <CheckCircle className="mr-2 h-4 w-4" />
            Mark as Done
          </Button>
        )}
      </div>

      <AlertDialog open={confirmDialog !== null} onOpenChange={() => setConfirmDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmDialog === 'confirm' && 'Confirm Operation'}
              {confirmDialog === 'done' && 'Complete Operation'}
              {confirmDialog === 'cancel' && 'Cancel Operation'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDialog === 'confirm' && 'This will confirm the operation and prepare it for processing.'}
              {confirmDialog === 'done' && 'This will mark the operation as complete and update stock levels.'}
              {confirmDialog === 'cancel' && 'This will cancel the operation. This action cannot be undone.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmDialog && handleAction(confirmDialog)}
              className={confirmDialog === 'cancel' ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : ''}
            >
              {confirmDialog === 'confirm' && 'Confirm'}
              {confirmDialog === 'done' && 'Mark as Done'}
              {confirmDialog === 'cancel' && 'Cancel Operation'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
