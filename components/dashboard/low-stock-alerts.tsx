import { Empty } from '@/components/ui/empty'
import { AlertTriangle, Package } from 'lucide-react'
import Link from 'next/link'

type Product = {
  id: string
  name: string
  sku: string
  min_stock_level: number
  stock: { quantity: number }[]
}

interface LowStockAlertsProps {
  products: Product[]
}

export function LowStockAlerts({ products }: LowStockAlertsProps) {
  if (products.length === 0) {
    return (
      <Empty>
        <Empty.Icon icon={Package} />
        <Empty.Title>All stocked up</Empty.Title>
        <Empty.Description>
          No products are below minimum stock levels.
        </Empty.Description>
      </Empty>
    )
  }

  return (
    <div className="space-y-4">
      {products.map((product) => {
        const currentStock = product.stock?.reduce((sum, s) => sum + s.quantity, 0) || 0
        const deficit = product.min_stock_level - currentStock
        
        return (
          <Link
            key={product.id}
            href={`/products/${product.id}`}
            className="flex items-center gap-4 rounded-lg border border-amber-200 bg-amber-50 p-3 transition-colors hover:bg-amber-100"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{product.name}</p>
              <p className="text-sm text-muted-foreground">SKU: {product.sku}</p>
            </div>
            <div className="text-right">
              <p className="font-medium text-amber-700">{currentStock} / {product.min_stock_level}</p>
              <p className="text-xs text-muted-foreground">Need {deficit} more</p>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
