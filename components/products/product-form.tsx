'use client'

import { useForm } from 'react-hook-form'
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
import { Switch } from '@/components/ui/switch'
import { Field, FieldGroup, FieldLabel, FieldSet, FieldLegend } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { Product, Category } from '@/lib/types/database'
import { CategoryDialog } from '@/components/settings/category-dialog'
import { Plus } from 'lucide-react'

const productSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  sku: z.string().min(1, 'SKU is required'),
  barcode: z.string().optional(),
  description: z.string().optional(),
  category_id: z.string().optional(),
  unit_of_measure: z.string().default('unit'),
  cost_price: z.coerce.number().min(0).default(0),
  sale_price: z.coerce.number().min(0).default(0),
  min_stock_level: z.coerce.number().min(0).default(0),
  max_stock_level: z.coerce.number().min(0).optional(),
  is_active: z.boolean().default(true),
})

type ProductFormData = z.infer<typeof productSchema>

interface ProductFormProps {
  product?: Product
  categories: Category[]
}

export function ProductForm({ product, categories }: ProductFormProps) {
  const router = useRouter()
  const [localCategories, setLocalCategories] = useState<Category[]>(categories)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: product?.name || '',
      sku: product?.sku || '',
      barcode: product?.barcode || '',
      description: product?.description || '',
      category_id: product?.category_id || undefined,
      unit_of_measure: product?.unit_of_measure || 'unit',
      cost_price: product?.cost_price || 0,
      sale_price: product?.sale_price || 0,
      min_stock_level: product?.min_stock_level || 0,
      max_stock_level: product?.max_stock_level || undefined,
      is_active: product?.is_active ?? true,
    },
  })

  const isActive = watch('is_active')
  const categoryId = watch('category_id')

  const onSubmit = async (data: ProductFormData) => {
    setIsSubmitting(true)
    setError(null)

    const supabase = createClient()

    try {
      const payload = {
        ...data,
        category_id: data.category_id || null,
        max_stock_level: data.max_stock_level || null,
        barcode: data.barcode || null,
        description: data.description || null,
      }

      if (product) {
        const { error } = await supabase
          .from('products')
          .update(payload)
          .eq('id', product.id)

        if (error) throw error
      } else {
        const { error } = await supabase
          .from('products')
          .insert(payload)

        if (error) throw error
      }

      router.push('/products')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-2xl">
      <FieldGroup>
        <FieldSet>
          <FieldLegend>Basic Information</FieldLegend>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="name">Product Name *</FieldLabel>
              <Input
                id="name"
                {...register('name')}
                placeholder="Enter product name"
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="sku">SKU *</FieldLabel>
                <Input
                  id="sku"
                  {...register('sku')}
                  placeholder="e.g., PROD-001"
                  className="font-mono"
                />
                {errors.sku && (
                  <p className="text-sm text-destructive">{errors.sku.message}</p>
                )}
              </Field>
              <Field>
                <FieldLabel htmlFor="barcode">Barcode</FieldLabel>
                <Input
                  id="barcode"
                  {...register('barcode')}
                  placeholder="Enter barcode"
                  className="font-mono"
                />
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="description">Description</FieldLabel>
              <Textarea
                id="description"
                {...register('description')}
                placeholder="Enter product description"
                rows={3}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="category">Category</FieldLabel>
                <div className="flex gap-2">
                  <Select
                    value={categoryId || ''}
                    onValueChange={(value) => setValue('category_id', value || undefined)}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder={localCategories.length === 0 ? 'No categories yet' : 'Select category'} />
                    </SelectTrigger>
                    <SelectContent>
                      {localCategories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <CategoryDialog
                    onCreated={(newCat) => {
                      setLocalCategories((prev) => [...prev, newCat])
                      setValue('category_id', newCat.id)
                    }}
                  >
                    <Button type="button" variant="outline" size="icon" title="Create new category">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </CategoryDialog>
                </div>
              </Field>
              <Field>
                <FieldLabel htmlFor="unit_of_measure">Unit of Measure</FieldLabel>
                <Input
                  id="unit_of_measure"
                  {...register('unit_of_measure')}
                  placeholder="e.g., unit, kg, liter"
                />
              </Field>
            </div>
          </FieldGroup>
        </FieldSet>

        <FieldSet>
          <FieldLegend>Pricing</FieldLegend>
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="cost_price">Cost Price</FieldLabel>
                <Input
                  id="cost_price"
                  type="number"
                  step="0.01"
                  {...register('cost_price')}
                  placeholder="0.00"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="sale_price">Sale Price</FieldLabel>
                <Input
                  id="sale_price"
                  type="number"
                  step="0.01"
                  {...register('sale_price')}
                  placeholder="0.00"
                />
              </Field>
            </div>
          </FieldGroup>
        </FieldSet>

        <FieldSet>
          <FieldLegend>Stock Levels</FieldLegend>
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="min_stock_level">Minimum Stock Level</FieldLabel>
                <Input
                  id="min_stock_level"
                  type="number"
                  {...register('min_stock_level')}
                  placeholder="0"
                />
                <p className="text-xs text-muted-foreground">
                  Alert when stock falls below this level
                </p>
              </Field>
              <Field>
                <FieldLabel htmlFor="max_stock_level">Maximum Stock Level</FieldLabel>
                <Input
                  id="max_stock_level"
                  type="number"
                  {...register('max_stock_level')}
                  placeholder="Optional"
                />
              </Field>
            </div>
          </FieldGroup>
        </FieldSet>

        <FieldSet>
          <FieldLegend>Status</FieldLegend>
          <div className="flex items-center gap-3">
            <Switch
              id="is_active"
              checked={isActive}
              onCheckedChange={(checked) => setValue('is_active', checked)}
            />
            <FieldLabel htmlFor="is_active" className="mb-0">
              Product is active
            </FieldLabel>
          </div>
          <p className="text-sm text-muted-foreground">
            Inactive products won&apos;t appear in operations
          </p>
        </FieldSet>

        {error && (
          <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Spinner className="mr-2" />}
            {product ? 'Update Product' : 'Create Product'}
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
