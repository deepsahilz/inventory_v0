import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Pencil, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

interface ProductPageProps {
  params: Promise<{ id: string }>
}

async function getProduct(id: string) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('products')
    .select(`
      *,
      category:categories (id, name),
      stock (
        id,
        quantity,
        reserved_quantity,
        location:locations (
          id,
          name,
          warehouse:warehouses (id, name)
        )
      )
    `)
    .eq('id', id)
    .single()

  if (error || !data) {
    return null
  }

  return data
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params
  const product = await getProduct(id)

  if (!product) {
    notFound()
  }

  const totalStock = product.stock?.reduce((sum, s) => sum + s.quantity, 0) || 0
  const totalReserved = product.stock?.reduce((sum, s) => sum + s.reserved_quantity, 0) || 0
  const availableStock = totalStock - totalReserved
  const isLowStock = totalStock < (product.min_stock_level || 0)

  return (
    <div className="p-6">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/products">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{product.name}</h1>
            <Badge variant={product.is_active ? 'default' : 'secondary'}>
              {product.is_active ? 'Active' : 'Inactive'}
            </Badge>
            {isLowStock && (
              <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                Low Stock
              </Badge>
            )}
          </div>
          <p className="text-muted-foreground">SKU: {product.sku}</p>
        </div>
        <Button asChild>
          <Link href={`/products/${id}/edit`}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </Link>
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Stock</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalStock}</div>
            <p className="text-xs text-muted-foreground">
              {product.unit_of_measure}s across all locations
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Available</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{availableStock}</div>
            <p className="text-xs text-muted-foreground">
              {totalReserved} reserved
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Price</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${product.sale_price.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              Cost: ${product.cost_price.toFixed(2)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 mt-6">
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
            <CardDescription>Product information</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Category</dt>
                <dd>{product.category?.name || '-'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Barcode</dt>
                <dd className="font-mono">{product.barcode || '-'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Unit of Measure</dt>
                <dd>{product.unit_of_measure}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Min Stock Level</dt>
                <dd>{product.min_stock_level}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Max Stock Level</dt>
                <dd>{product.max_stock_level || '-'}</dd>
              </div>
            </dl>
            {product.description && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-sm text-muted-foreground">{product.description}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Stock by Location</CardTitle>
            <CardDescription>Inventory in each warehouse location</CardDescription>
          </CardHeader>
          <CardContent>
            {product.stock && product.stock.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Location</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Reserved</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {product.stock.map((stock) => (
                    <TableRow key={stock.id}>
                      <TableCell>
                        <div className="font-medium">{stock.location?.warehouse?.name}</div>
                        <div className="text-xs text-muted-foreground">{stock.location?.name}</div>
                      </TableCell>
                      <TableCell className="text-right">{stock.quantity}</TableCell>
                      <TableCell className="text-right">{stock.reserved_quantity}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                No stock in any location
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
