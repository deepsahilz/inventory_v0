import { WarehouseForm } from '@/components/settings/warehouse-form'

export default function NewWarehousePage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Add Warehouse</h1>
        <p className="text-muted-foreground">Create a new storage location</p>
      </div>

      <WarehouseForm />
    </div>
  )
}
