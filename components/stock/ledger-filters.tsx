'use client'

import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useTransition } from 'react'

interface LedgerFiltersProps {
  products: { id: string; name: string }[]
  warehouses: { id: string; name: string }[]
}

export function LedgerFilters({ products, warehouses }: LedgerFiltersProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const createQueryString = useCallback(
    (params: Record<string, string | null>) => {
      const newParams = new URLSearchParams(searchParams.toString())
      
      Object.entries(params).forEach(([key, value]) => {
        if (value === null || value === '' || value === 'all') {
          newParams.delete(key)
        } else {
          newParams.set(key, value)
        }
      })

      return newParams.toString()
    },
    [searchParams]
  )

  const handleFilterChange = (key: string, value: string) => {
    startTransition(() => {
      router.push(`/stock/ledger?${createQueryString({ [key]: value })}`)
    })
  }

  return (
    <div className="flex flex-wrap gap-4 mb-6">
      <Select
        value={searchParams.get('product') || 'all'}
        onValueChange={(value) => handleFilterChange('product', value)}
      >
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder="All Products" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Products</SelectItem>
          {products.map((product) => (
            <SelectItem key={product.id} value={product.id}>
              {product.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={searchParams.get('warehouse') || 'all'}
        onValueChange={(value) => handleFilterChange('warehouse', value)}
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="All Warehouses" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Warehouses</SelectItem>
          {warehouses.map((warehouse) => (
            <SelectItem key={warehouse.id} value={warehouse.id}>
              {warehouse.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Input
        type="date"
        placeholder="From date"
        value={searchParams.get('from') || ''}
        onChange={(e) => handleFilterChange('from', e.target.value)}
        className="w-[160px]"
      />

      <Input
        type="date"
        placeholder="To date"
        value={searchParams.get('to') || ''}
        onChange={(e) => handleFilterChange('to', e.target.value)}
        className="w-[160px]"
      />

      {isPending && (
        <div className="flex items-center text-sm text-muted-foreground">
          Loading...
        </div>
      )}
    </div>
  )
}
