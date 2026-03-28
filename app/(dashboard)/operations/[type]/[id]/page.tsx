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
import { ArrowLeft, CheckCircle, XCircle } from 'lucide-react'
import Link from 'next/link'
import { format } from 'date-fns'
import { OperationActions } from '@/components/operations/operation-actions'
import type { OperationType } from '@/lib/types/database'

interface OperationPageProps {
  params: Promise<{ type: string; id: string }>
}

const statusColors: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  confirmed: 'bg-blue-100 text-blue-800',
  done: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
}

async function getOperation(id: string) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('stock_operations')
    .select(`
      *,
      source_location:locations!stock_operations_source_location_id_fkey (
        id,
        name,
        warehouse:warehouses (id, name)
      ),
      destination_location:locations!stock_operations_destination_location_id_fkey (
        id,
        name,
        warehouse:warehouses (id, name)
      ),
      lines:operation_lines (
        id,
        quantity_planned,
        quantity_done,
        product:products (id, name, sku)
      ),
      created_by_profile:profiles!stock_operations_created_by_fkey (
        id,
        full_name,
        email
      )
    `)
    .eq('id', id)
    .single()

  if (error || !data) {
    return null
  }

  return data
}

export default async function OperationPage({ params }: OperationPageProps) {
  const { type, id } = await params
  const operation = await getOperation(id)

  if (!operation) {
    notFound()
  }

  const operationType = operation.operation_type as OperationType
  const basePath = `/operations/${type}`

  return (
    <div className="p-6">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" asChild>
          <Link href={basePath}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{operation.reference}</h1>
            <Badge variant="outline" className={statusColors[operation.status]}>
              {operation.status}
            </Badge>
          </div>
          <p className="text-muted-foreground capitalize">{operation.operation_type}</p>
        </div>
        <OperationActions operation={operation} operationType={operationType} />
      </div>

      <div className="grid gap-6 md:grid-cols-3 mb-6">
        {operation.source_location && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Source</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="font-medium">{operation.source_location.warehouse?.name}</div>
              <p className="text-sm text-muted-foreground">{operation.source_location.name}</p>
            </CardContent>
          </Card>
        )}
        {operation.destination_location && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Destination</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="font-medium">{operation.destination_location.warehouse?.name}</div>
              <p className="text-sm text-muted-foreground">{operation.destination_location.name}</p>
            </CardContent>
          </Card>
        )}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Date</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-medium">
              {operation.scheduled_date 
                ? format(new Date(operation.scheduled_date), 'MMM d, yyyy')
                : 'Not scheduled'}
            </div>
            <p className="text-sm text-muted-foreground">
              Created {format(new Date(operation.created_at), 'MMM d, yyyy')}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Products</CardTitle>
          <CardDescription>Items in this operation</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead className="text-right">Planned</TableHead>
                <TableHead className="text-right">Done</TableHead>
                <TableHead className="text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {operation.lines?.map((line) => {
                const isComplete = line.quantity_done >= line.quantity_planned
                return (
                  <TableRow key={line.id}>
                    <TableCell className="font-medium">{line.product?.name}</TableCell>
                    <TableCell className="font-mono text-sm">{line.product?.sku}</TableCell>
                    <TableCell className="text-right">{line.quantity_planned}</TableCell>
                    <TableCell className="text-right">{line.quantity_done}</TableCell>
                    <TableCell className="text-right">
                      {isComplete ? (
                        <CheckCircle className="h-4 w-4 text-green-600 inline" />
                      ) : (
                        <span className="text-amber-600">
                          {line.quantity_done}/{line.quantity_planned}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {operation.notes && (
        <Card>
          <CardHeader>
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{operation.notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
