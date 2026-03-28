'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { Plus, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { Product, Warehouse, Location, OperationType } from '@/lib/types/database'
import { LocationDialog } from '@/components/settings/location-dialog'

const operationLineSchema = z.object({
  product_id: z.string().min(1, 'Product is required'),
  quantity_planned: z.coerce.number().min(1, 'Quantity must be at least 1'),
})

const operationSchema = z.object({
  source_location_id: z.string().optional(),
  destination_location_id: z.string().optional(),
  scheduled_date: z.string().optional(),
  notes: z.string().optional(),
  lines: z.array(operationLineSchema).min(1, 'At least one product is required'),
})

type OperationFormData = z.infer<typeof operationSchema>

interface OperationFormProps {
  operationType: OperationType
  products: Product[]
  warehouses: (Warehouse & { locations: Location[] })[]
}

const operationConfig: Record<OperationType, {
  label: string
  requiresSource: boolean
  requiresDestination: boolean
  referencePrefix: string
}> = {
  receipt: { label: 'Receipt', requiresSource: false, requiresDestination: true, referencePrefix: 'RCP' },
  delivery: { label: 'Delivery', requiresSource: true, requiresDestination: false, referencePrefix: 'DLV' },
  transfer: { label: 'Transfer', requiresSource: true, requiresDestination: true, referencePrefix: 'TRF' },
  adjustment: { label: 'Adjustment', requiresSource: false, requiresDestination: true, referencePrefix: 'ADJ' },
}

export function OperationForm({ operationType, products, warehouses }: OperationFormProps) {
  const router = useRouter()
  const [localWarehouses, setLocalWarehouses] = useState<(Warehouse & { locations: Location[] })[]>(warehouses)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const config = operationConfig[operationType]

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    setValue,
    watch,
  } = useForm<OperationFormData>({
    resolver: zodResolver(operationSchema),
    defaultValues: {
      lines: [{ product_id: '', quantity_planned: 1 }],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'lines',
  })

  const sourceLocationId = watch('source_location_id')
  const destinationLocationId = watch('destination_location_id')

  const generateReference = () => {
    const timestamp = Date.now().toString(36).toUpperCase()
    return `${config.referencePrefix}-${timestamp}`
  }

  const onSubmit = async (data: OperationFormData) => {
    setIsSubmitting(true)
    setError(null)

    const supabase = createClient()

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Create operation
      const { data: operation, error: opError } = await supabase
        .from('stock_operations')
        .insert({
          reference: generateReference(),
          operation_type: operationType,
          status: 'draft',
          source_location_id: data.source_location_id || null,
          destination_location_id: data.destination_location_id || null,
          scheduled_date: data.scheduled_date || null,
          notes: data.notes || null,
          created_by: user.id,
        })
        .select()
        .single()

      if (opError) throw opError

      // Create operation lines
      const lines = data.lines.map(line => ({
        operation_id: operation.id,
        product_id: line.product_id,
        quantity_planned: line.quantity_planned,
        quantity_done: 0,
      }))

      const { error: linesError } = await supabase
        .from('operation_lines')
        .insert(lines)

      if (linesError) throw linesError

      router.push(`/operations/${operationType}s/${operation.id}`)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create operation')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Flatten locations for easier selection
  const allLocations = localWarehouses.flatMap(w =>
    w.locations.map(l => ({
      ...l,
      warehouseName: w.name,
      warehouseId: w.id,
    }))
  )

  const handleLocationCreated = (newLoc: Location & { warehouseName: string; warehouseId: string }) => {
    setLocalWarehouses((prev) => {
      const exists = prev.find((w) => w.id === newLoc.warehouseId)
      if (exists) {
        return prev.map((w) =>
          w.id === newLoc.warehouseId ? { ...w, locations: [...w.locations, newLoc] } : w
        )
      }
      return [...prev, { id: newLoc.warehouseId, name: newLoc.warehouseName, code: '', is_active: true, created_at: '', updated_at: '', address: null, locations: [newLoc] }]
    })
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-3xl">
      <FieldGroup>
        <Card>
          <CardHeader>
            <CardTitle>Location</CardTitle>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              {config.requiresSource && (
                <Field>
                  <FieldLabel>Source Location *</FieldLabel>
                  <div className="flex gap-2">
                    <Select
                      value={sourceLocationId || ''}
                      onValueChange={(value) => setValue('source_location_id', value)}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder={allLocations.length === 0 ? 'No locations yet' : 'Select source location'} />
                      </SelectTrigger>
                      <SelectContent>
                        {allLocations.map((location) => (
                          <SelectItem key={location.id} value={location.id}>
                            {location.warehouseName} - {location.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <LocationDialog warehouses={localWarehouses} onCreated={(loc) => { handleLocationCreated(loc); setValue('source_location_id', loc.id) }}>
                      <Button type="button" variant="outline" size="icon" title="Add location">
                        <Plus className="h-4 w-4" />
                      </Button>
                    </LocationDialog>
                  </div>
                </Field>
              )}

              {config.requiresDestination && (
                <Field>
                  <FieldLabel>Destination Location *</FieldLabel>
                  <div className="flex gap-2">
                    <Select
                      value={destinationLocationId || ''}
                      onValueChange={(value) => setValue('destination_location_id', value)}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder={allLocations.length === 0 ? 'No locations yet' : 'Select destination location'} />
                      </SelectTrigger>
                      <SelectContent>
                        {allLocations.map((location) => (
                          <SelectItem key={location.id} value={location.id}>
                            {location.warehouseName} - {location.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <LocationDialog warehouses={localWarehouses} onCreated={(loc) => { handleLocationCreated(loc); setValue('destination_location_id', loc.id) }}>
                      <Button type="button" variant="outline" size="icon" title="Add location">
                        <Plus className="h-4 w-4" />
                      </Button>
                    </LocationDialog>
                  </div>
                </Field>
              )}

              <Field>
                <FieldLabel>Scheduled Date</FieldLabel>
                <Input
                  type="date"
                  {...register('scheduled_date')}
                />
              </Field>

              <Field>
                <FieldLabel>Notes</FieldLabel>
                <Textarea
                  {...register('notes')}
                  placeholder="Optional notes for this operation"
                  rows={2}
                />
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Products</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => append({ product_id: '', quantity_planned: 1 })}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Product
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {fields.map((field, index) => (
                <div key={field.id} className="flex gap-4 items-end">
                  <Field className="flex-1">
                    {index === 0 && <FieldLabel>Product</FieldLabel>}
                    <Select
                      value={watch(`lines.${index}.product_id`) || ''}
                      onValueChange={(value) => setValue(`lines.${index}.product_id`, value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select product" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.name} ({product.sku})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.lines?.[index]?.product_id && (
                      <p className="text-sm text-destructive">
                        {errors.lines[index]?.product_id?.message}
                      </p>
                    )}
                  </Field>
                  <Field className="w-32">
                    {index === 0 && <FieldLabel>Quantity</FieldLabel>}
                    <Input
                      type="number"
                      min="1"
                      {...register(`lines.${index}.quantity_planned`)}
                    />
                    {errors.lines?.[index]?.quantity_planned && (
                      <p className="text-sm text-destructive">
                        {errors.lines[index]?.quantity_planned?.message}
                      </p>
                    )}
                  </Field>
                  {fields.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-destructive"
                      onClick={() => remove(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
            {errors.lines?.root && (
              <p className="text-sm text-destructive mt-2">
                {errors.lines.root.message}
              </p>
            )}
          </CardContent>
        </Card>

        {error && (
          <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Spinner className="mr-2" />}
            Create {config.label}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
