import { createClient } from '@/lib/supabase/server'
import { ProductForm } from '@/components/products/product-form'
import type { Category } from '@/lib/types/database'

async function getCategories() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('categories')
    .select('*')
    .order('name')
  
  return (data || []) as Category[]
}

export default async function NewProductPage() {
  const categories = await getCategories()

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Add Product</h1>
        <p className="text-muted-foreground">Create a new product in your catalog</p>
      </div>

      <ProductForm categories={categories} />
    </div>
  )
}
