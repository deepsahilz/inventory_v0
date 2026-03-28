import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Empty } from '@/components/ui/empty'
import { Plus, Warehouse, MapPin } from 'lucide-react'
import Link from 'next/link'
import { WarehouseActions } from '@/components/settings/warehouse-actions'

async function getWarehouses() {
  const supabase = await createClient()
  
  const { data } = await supabase
    .from('warehouses')
    .select(`
      *,
      locations (
        id,
        name,
        barcode,
        is_active
      )
    `)
    .order('name')

  return data || []
}

export default async function WarehousesSettingsPage() {
  const warehouses = await getWarehouses()

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Warehouses</h1>
          <p className="text-muted-foreground">Manage storage locations</p>
        </div>
        <Button asChild>
          <Link href="/settings/warehouses/new">
            <Plus className="mr-2 h-4 w-4" />
            Add Warehouse
          </Link>
        </Button>
      </div>

      {warehouses.length === 0 ? (
        <Empty>
          <Empty.Icon icon={Warehouse} />
          <Empty.Title>No warehouses</Empty.Title>
          <Empty.Description>
            Create your first warehouse to start managing inventory locations.
          </Empty.Description>
          <Empty.Actions>
            <Button asChild>
              <Link href="/settings/warehouses/new">Add Warehouse</Link>
            </Button>
          </Empty.Actions>
        </Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {warehouses.map((warehouse) => (
            <Card key={warehouse.id}>
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    {warehouse.name}
                    {!warehouse.is_active && (
                      <Badge variant="secondary">Inactive</Badge>
                    )}
                  </CardTitle>
                  <CardDescription className="font-mono">{warehouse.code}</CardDescription>
                </div>
                <WarehouseActions warehouse={warehouse} />
              </CardHeader>
              <CardContent>
                {warehouse.address && (
                  <p className="text-sm text-muted-foreground mb-3">{warehouse.address}</p>
                )}
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span>{warehouse.locations?.length || 0} locations</span>
                </div>
                {warehouse.locations && warehouse.locations.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {warehouse.locations.slice(0, 5).map((location) => (
                      <Badge key={location.id} variant="outline" className="text-xs">
                        {location.name}
                      </Badge>
                    ))}
                    {warehouse.locations.length > 5 && (
                      <Badge variant="outline" className="text-xs">
                        +{warehouse.locations.length - 5} more
                      </Badge>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
