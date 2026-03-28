'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { createClient } from '@/lib/supabase/client'
import type { Warehouse } from '@/lib/types/database'

const warehouseSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  code: z.string().min(1, 'Code is required').max(10, 'Code must be 10 characters or less'),
  address: z.string().optional(),
  is_active: z.boolean().default(true),
})

type WarehouseFormData = z.infer<typeof warehouseSchema>

interface WarehouseFormProps {
  warehouse?: Warehouse
}

export function WarehouseForm({ warehouse }: WarehouseFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<WarehouseFormData>({
    resolver: zodResolver(warehouseSchema),
    defaultValues: {
      name: warehouse?.name || '',
      code: warehouse?.code || '',
      address: warehouse?.address || '',
      is_active: warehouse?.is_active ?? true,
    },
  })

  const isActive = watch('is_active')

  const onSubmit = async (data: WarehouseFormData) => {
    setIsSubmitting(true)
    setError(null)

    const supabase = createClient()

    try {
      const payload = {
        ...data,
        code: data.code.toUpperCase(),
        address: data.address || null,
      }

      if (warehouse) {
        const { error } = await supabase
          .from('warehouses')
          .update(payload)
          .eq('id', warehouse.id)

        if (error) throw error
      } else {
        const { error } = await supabase
          .from('warehouses')
          .insert(payload)

        if (error) throw error
      }

      router.push('/settings/warehouses')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save warehouse')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-lg">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">Warehouse Name *</FieldLabel>
          <Input
            id="name"
            {...register('name')}
            placeholder="e.g., Main Warehouse"
          />
          {errors.name && (
            <p className="text-sm text-destructive">{errors.name.message}</p>
          )}
        </Field>

        <Field>
          <FieldLabel htmlFor="code">Code *</FieldLabel>
          <Input
            id="code"
            {...register('code')}
            placeholder="e.g., WH01"
            className="font-mono uppercase"
            maxLength={10}
          />
          {errors.code && (
            <p className="text-sm text-destructive">{errors.code.message}</p>
          )}
          <p className="text-xs text-muted-foreground">
            Short unique identifier (max 10 characters)
          </p>
        </Field>

        <Field>
          <FieldLabel htmlFor="address">Address</FieldLabel>
          <Textarea
            id="address"
            {...register('address')}
            placeholder="Warehouse address"
            rows={2}
          />
        </Field>

        <Field>
          <div className="flex items-center gap-3">
            <Switch
              id="is_active"
              checked={isActive}
              onCheckedChange={(checked) => setValue('is_active', checked)}
            />
            <FieldLabel htmlFor="is_active" className="mb-0">
              Warehouse is active
            </FieldLabel>
          </div>
        </Field>

        {error && (
          <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Spinner className="mr-2" />}
            {warehouse ? 'Update Warehouse' : 'Create Warehouse'}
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
