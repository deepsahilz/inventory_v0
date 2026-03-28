'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { createClient } from '@/lib/supabase/client'
import type { Location, Warehouse } from '@/lib/types/database'

const schema = z.object({
  warehouse_id: z.string().min(1, 'Warehouse is required'),
  location_name: z.string().min(1, 'Location name is required'),
})

type FormData = z.infer<typeof schema>

type LocationWithWarehouse = Location & { warehouseName: string; warehouseId: string }

interface LocationDialogProps {
  children: React.ReactNode
  warehouses: (Warehouse & { locations: Location[] })[]
  onCreated: (location: LocationWithWarehouse) => void
}

export function LocationDialog({ children, warehouses, onCreated }: LocationDialogProps) {
  const [open, setOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [localWarehouses, setLocalWarehouses] = useState(warehouses)
  const [showNewWarehouse, setShowNewWarehouse] = useState(warehouses.length === 0)
  const [newWarehouseName, setNewWarehouseName] = useState('')
  const [newWarehouseCode, setNewWarehouseCode] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { warehouse_id: warehouses.length === 0 ? '__new__' : '', location_name: '' },
  })

  const warehouseId = watch('warehouse_id')

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true)
    setError(null)
    const supabase = createClient()

    try {
      let finalWarehouseId = data.warehouse_id

      // Create new warehouse if needed
      if (data.warehouse_id === '__new__') {
        if (!newWarehouseName.trim() || !newWarehouseCode.trim()) {
          throw new Error('Warehouse name and code are required')
        }
        const { data: wh, error: whErr } = await supabase
          .from('warehouses')
          .insert({ name: newWarehouseName.trim(), code: newWarehouseCode.trim().toUpperCase(), is_active: true })
          .select()
          .single()
        if (whErr) throw whErr
        finalWarehouseId = wh.id
        setLocalWarehouses((prev) => [...prev, { ...wh, locations: [] }])
      }

      // Create location
      const { data: loc, error: locErr } = await supabase
        .from('locations')
        .insert({ warehouse_id: finalWarehouseId, name: data.location_name.trim(), is_active: true })
        .select()
        .single()
      if (locErr) throw locErr

      const warehouse = localWarehouses.find((w) => w.id === finalWarehouseId)
      const warehouseName = warehouse?.name || newWarehouseName

      onCreated({ ...loc, warehouseName, warehouseId: finalWarehouseId } as LocationWithWarehouse)
      setOpen(false)
      reset()
      setNewWarehouseName('')
      setNewWarehouseCode('')
      setShowNewWarehouse(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create location')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogHeader>
            <DialogTitle>Add Location</DialogTitle>
            <DialogDescription>
              Create a warehouse location to use in operations.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <FieldGroup>
              <Field>
                <FieldLabel>Warehouse *</FieldLabel>
                {!showNewWarehouse ? (
                  <div className="flex gap-2">
                    <Select
                      value={warehouseId}
                      onValueChange={(v) => {
                        if (v === '__new__') { setShowNewWarehouse(true); setValue('warehouse_id', '__new__') }
                        else setValue('warehouse_id', v)
                      }}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Select warehouse" />
                      </SelectTrigger>
                      <SelectContent>
                        {localWarehouses.map((w) => (
                          <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                        ))}
                        <SelectItem value="__new__">+ Create new warehouse</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        placeholder="Warehouse name"
                        value={newWarehouseName}
                        onChange={(e) => setNewWarehouseName(e.target.value)}
                      />
                      <Input
                        placeholder="Code (e.g. WH01)"
                        value={newWarehouseCode}
                        onChange={(e) => setNewWarehouseCode(e.target.value.toUpperCase())}
                        maxLength={10}
                        className="font-mono uppercase"
                      />
                    </div>
                    {localWarehouses.length > 0 && (
                      <button
                        type="button"
                        className="text-xs text-muted-foreground underline"
                        onClick={() => { setShowNewWarehouse(false); setValue('warehouse_id', '') }}
                      >
                        ← Select existing warehouse
                      </button>
                    )}
                  </div>
                )}
                {errors.warehouse_id && (
                  <p className="text-sm text-destructive">{errors.warehouse_id.message}</p>
                )}
              </Field>

              <Field>
                <FieldLabel>Location Name *</FieldLabel>
                <Input
                  {...register('location_name')}
                  placeholder="e.g., Main Storage, Rack A, Shelf 1"
                />
                {errors.location_name && (
                  <p className="text-sm text-destructive">{errors.location_name.message}</p>
                )}
              </Field>

              {error && (
                <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                  {error}
                </div>
              )}
            </FieldGroup>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner className="mr-2" />}
              Create Location
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
