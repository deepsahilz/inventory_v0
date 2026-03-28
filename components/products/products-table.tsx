'use client'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Empty } from '@/components/ui/empty'
import { MoreHorizontal, Pencil, Eye, Trash2, Package } from 'lucide-react'
import Link from 'next/link'
import type { Product, Stock, Category } from '@/lib/types/database'

type ProductWithRelations = Product & {
  category?: Category | null
  stock?: Pick<Stock, 'quantity' | 'location_id'>[]
}

interface ProductsTableProps {
  products: ProductWithRelations[]
}

export function ProductsTable({ products }: ProductsTableProps) {
  if (products.length === 0) {
    return (
      <Empty>
        <Empty.Icon icon={Package} />
        <Empty.Title>No products found</Empty.Title>
        <Empty.Description>
          Get started by adding your first product to the catalog.
        </Empty.Description>
        <Empty.Actions>
          <Button asChild>
            <Link href="/products/new">Add Product</Link>
          </Button>
        </Empty.Actions>
      </Empty>
    )
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Product</TableHead>
            <TableHead>SKU</TableHead>
            <TableHead>Category</TableHead>
            <TableHead className="text-right">Stock</TableHead>
            <TableHead className="text-right">Price</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-[50px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product) => {
            const totalStock = product.stock?.reduce((sum, s) => sum + s.quantity, 0) || 0
            const isLowStock = totalStock < (product.min_stock_level || 0)
            
            return (
              <TableRow key={product.id}>
                <TableCell>
                  <Link 
                    href={`/products/${product.id}`}
                    className="font-medium hover:underline"
                  >
                    {product.name}
                  </Link>
                </TableCell>
                <TableCell className="font-mono text-sm">{product.sku}</TableCell>
                <TableCell>{product.category?.name || '-'}</TableCell>
                <TableCell className="text-right">
                  <span className={isLowStock ? 'text-amber-600 font-medium' : ''}>
                    {totalStock}
                  </span>
                  {isLowStock && (
                    <span className="text-xs text-muted-foreground ml-1">
                      (min: {product.min_stock_level})
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  ${product.sale_price.toFixed(2)}
                </TableCell>
                <TableCell>
                  <Badge variant={product.is_active ? 'default' : 'secondary'}>
                    {product.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Open menu</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/products/${product.id}`}>
                          <Eye className="mr-2 h-4 w-4" />
                          View
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href={`/products/${product.id}/edit`}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="text-destructive">
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
