import { Badge } from '@/components/ui/badge'
import { Empty } from '@/components/ui/empty'
import { ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight, ClipboardList } from 'lucide-react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'

type Operation = {
  id: string
  reference: string
  operation_type: string
  status: string
  created_at: string
  source_location?: {
    name: string
    warehouse?: { name: string }
  } | null
  destination_location?: {
    name: string
    warehouse?: { name: string }
  } | null
}

interface RecentOperationsProps {
  operations: Operation[]
}

const operationIcons: Record<string, typeof ArrowDownToLine> = {
  receipt: ArrowDownToLine,
  delivery: ArrowUpFromLine,
  transfer: ArrowLeftRight,
  adjustment: ClipboardList,
}

const statusColors: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  confirmed: 'bg-blue-100 text-blue-800',
  done: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
}

export function RecentOperations({ operations }: RecentOperationsProps) {
  if (operations.length === 0) {
    return (
      <Empty>
        <Empty.Icon icon={ClipboardList} />
        <Empty.Title>No operations yet</Empty.Title>
        <Empty.Description>
          Create your first stock operation to see it here.
        </Empty.Description>
      </Empty>
    )
  }

  return (
    <div className="space-y-4">
      {operations.map((operation) => {
        const Icon = operationIcons[operation.operation_type] || ClipboardList
        const href = `/operations/${operation.operation_type}s/${operation.id}`
        
        return (
          <Link
            key={operation.id}
            href={href}
            className="flex items-center gap-4 rounded-lg border p-3 transition-colors hover:bg-muted/50"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
              <Icon className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium truncate">{operation.reference}</span>
                <Badge variant="outline" className={statusColors[operation.status]}>
                  {operation.status}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground truncate">
                {operation.operation_type === 'receipt' && operation.destination_location?.warehouse?.name}
                {operation.operation_type === 'delivery' && operation.source_location?.warehouse?.name}
                {operation.operation_type === 'transfer' && (
                  <>
                    {operation.source_location?.warehouse?.name} → {operation.destination_location?.warehouse?.name}
                  </>
                )}
                {operation.operation_type === 'adjustment' && (
                  operation.destination_location?.warehouse?.name || operation.source_location?.warehouse?.name
                )}
              </p>
            </div>
            <div className="text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(operation.created_at), { addSuffix: true })}
            </div>
          </Link>
        )
      })}
    </div>
  )
}
