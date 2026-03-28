export type Profile = {
  id: string
  email: string | null
  full_name: string | null
  role: 'admin' | 'manager' | 'staff'
  created_at: string
  updated_at: string
}

export type Warehouse = {
  id: string
  name: string
  code: string
  address: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type Location = {
  id: string
  warehouse_id: string
  name: string
  barcode: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  warehouse?: Warehouse
}

export type Category = {
  id: string
  name: string
  description: string | null
  parent_id: string | null
  created_at: string
}

export type Product = {
  id: string
  name: string
  sku: string
  barcode: string | null
  description: string | null
  category_id: string | null
  unit_of_measure: string
  cost_price: number
  sale_price: number
  min_stock_level: number
  max_stock_level: number | null
  is_active: boolean
  image_url: string | null
  created_at: string
  updated_at: string
  category?: Category
}

export type Stock = {
  id: string
  product_id: string
  location_id: string
  quantity: number
  reserved_quantity: number
  updated_at: string
  product?: Product
  location?: Location
}

export type OperationType = 'receipt' | 'delivery' | 'transfer' | 'adjustment'
export type OperationStatus = 'draft' | 'confirmed' | 'done' | 'cancelled'

export type StockOperation = {
  id: string
  reference: string
  operation_type: OperationType
  status: OperationStatus
  source_location_id: string | null
  destination_location_id: string | null
  scheduled_date: string | null
  completed_date: string | null
  notes: string | null
  created_by: string | null
  created_at: string
  updated_at: string
  source_location?: Location
  destination_location?: Location
  lines?: OperationLine[]
}

export type OperationLine = {
  id: string
  operation_id: string
  product_id: string
  quantity_planned: number
  quantity_done: number
  created_at: string
  product?: Product
}

export type StockLedger = {
  id: string
  product_id: string
  location_id: string
  operation_id: string | null
  quantity_change: number
  quantity_after: number
  movement_type: string
  reference: string | null
  created_by: string | null
  created_at: string
  product?: Product
  location?: Location
}

// Dashboard types
export type DashboardStats = {
  totalProducts: number
  totalStock: number
  lowStockCount: number
  pendingOperations: number
}

export type StockByWarehouse = {
  warehouse_id: string
  warehouse_name: string
  total_quantity: number
  product_count: number
}
