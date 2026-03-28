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
import { MoreHorizontal, Eye, CheckCircle, XCircle, ClipboardList } from 'lucide-react'
import Link from 'next/link'
import { format } from 'date-fns'
import type { StockOperation, OperationType } from '@/lib/types/database'

type OperationWithRelations = StockOperation & {
  source_location?: { name: string; warehouse?: { name: string } } | null
  destination_location?: { name: string; warehouse?: { name: string } } | null
  lines?: { id: string }[]
}

interface OperationsListProps {
  operations: OperationWithRelations[]
  operationType: OperationType
}

const statusColors: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  confirmed: 'bg-blue-100 text-blue-800',
  done: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
}

const operationLabels: Record<OperationType, string> = {
  receipt: 'Receipt',
  delivery: 'Delivery',
  transfer: 'Transfer',
  adjustment: 'Adjustment',
}

export function OperationsList({ operations, operationType }: OperationsListProps) {
  const basePath = `/operations/${operationType}s`
  
  if (operations.length === 0) {
    return (
      <Empty>
        <Empty.Icon icon={ClipboardList} />
        <Empty.Title>No {operationLabels[operationType].toLowerCase()}s found</Empty.Title>
        <Empty.Description>
          Create your first {operationLabels[operationType].toLowerCase()} to get started.
        </Empty.Description>
        <Empty.Actions>
          <Button asChild>
            <Link href={`${basePath}/new`}>Create {operationLabels[operationType]}</Link>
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
            <TableHead>Reference</TableHead>
            {operationType === 'receipt' && <TableHead>Destination</TableHead>}
            {operationType === 'delivery' && <TableHead>Source</TableHead>}
            {operationType === 'transfer' && (
              <>
                <TableHead>From</TableHead>
                <TableHead>To</TableHead>
              </>
            )}
            {operationType === 'adjustment' && <TableHead>Location</TableHead>}
            <TableHead>Items</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-[50px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {operations.map((operation) => (
            <TableRow key={operation.id}>
              <TableCell>
                <Link
                  href={`${basePath}/${operation.id}`}
                  className="font-medium hover:underline"
                >
                  {operation.reference}
                </Link>
              </TableCell>
              {operationType === 'receipt' && (
                <TableCell>
                  {operation.destination_location?.warehouse?.name || '-'}
                  {operation.destination_location?.name && (
                    <span className="text-xs text-muted-foreground block">
                      {operation.destination_location.name}
                    </span>
                  )}
                </TableCell>
              )}
              {operationType === 'delivery' && (
                <TableCell>
                  {operation.source_location?.warehouse?.name || '-'}
                  {operation.source_location?.name && (
                    <span className="text-xs text-muted-foreground block">
                      {operation.source_location.name}
                    </span>
                  )}
                </TableCell>
              )}
              {operationType === 'transfer' && (
                <>
                  <TableCell>
                    {operation.source_location?.warehouse?.name || '-'}
                  </TableCell>
                  <TableCell>
                    {operation.destination_location?.warehouse?.name || '-'}
                  </TableCell>
                </>
              )}
              {operationType === 'adjustment' && (
                <TableCell>
                  {operation.destination_location?.warehouse?.name || 
                   operation.source_location?.warehouse?.name || '-'}
                </TableCell>
              )}
              <TableCell>{operation.lines?.length || 0}</TableCell>
              <TableCell>
                {operation.scheduled_date
                  ? format(new Date(operation.scheduled_date), 'MMM d, yyyy')
                  : format(new Date(operation.created_at), 'MMM d, yyyy')}
              </TableCell>
              <TableCell>
                <Badge variant="outline" className={statusColors[operation.status]}>
                  {operation.status}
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
                      <Link href={`${basePath}/${operation.id}`}>
                        <Eye className="mr-2 h-4 w-4" />
                        View Details
                      </Link>
                    </DropdownMenuItem>
                    {operation.status === 'draft' && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-green-600">
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Confirm
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive">
                          <XCircle className="mr-2 h-4 w-4" />
                          Cancel
                        </DropdownMenuItem>
                      </>
                    )}
                    {operation.status === 'confirmed' && (
                      <DropdownMenuItem className="text-green-600">
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Mark as Done
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
