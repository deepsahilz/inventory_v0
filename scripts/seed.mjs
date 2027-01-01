// seed.mjs - Seed script for CoreInventory
// Usage: npm run seed
//
// Authenticates with email/password against Supabase Auth and populates
// categories, warehouses, locations, products, stock, operations, and ledger.
// Override credentials with SEED_EMAIL and SEED_PASSWORD in .env or shell.

import { config } from 'dotenv'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
config({ path: resolve(__dirname, '../.env') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const SEED_EMAIL = process.env.SEED_EMAIL || 'deepsahil.online@gmail.com'
const SEED_PASSWORD = process.env.SEED_PASSWORD || 'sahil123'

if (!SUPABASE_URL || !ANON_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env')
  process.exit(1)
}

async function signIn(email, password) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  })

  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Sign-in failed (${res.status}): ${errText}`)
  }

  return res.json()
}

function createApi(accessToken) {
  const baseHeaders = {
    apikey: ANON_KEY,
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  }

  async function select(table, query = '') {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}${query}`, {
      headers: baseHeaders,
    })
    if (!res.ok) {
      throw new Error(`SELECT ${table} failed (${res.status}): ${await res.text()}`)
    }
    return res.json()
  }

  async function insert(table, rows) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: 'POST',
      headers: {
        ...baseHeaders,
        Prefer: 'return=representation',
      },
      body: JSON.stringify(rows),
    })
    if (!res.ok) {
      throw new Error(`INSERT ${table} failed (${res.status}): ${await res.text()}`)
    }
    return res.json()
  }

  return { select, insert }
}

async function seed() {
  console.log(`\nSigning in as ${SEED_EMAIL}...`)
  const auth = await signIn(SEED_EMAIL, SEED_PASSWORD)
  const userId = auth.user.id
  const api = createApi(auth.access_token)
  console.log(`  OK Signed in (user id: ${userId})\n`)

  // ── 1. Categories ──────────────────────────────────────────────────────────
  console.log('Inserting categories...')
  const categoryDefs = [
    { name: 'Electronics', description: 'Electronic devices, components, and accessories' },
    { name: 'Office Supplies', description: 'Stationery, paper, and general office materials' },
    { name: 'Furniture', description: 'Desks, chairs, shelving, and storage units' },
    { name: 'Packaging', description: 'Boxes, tape, bubble wrap, and packing materials' },
    { name: 'Tools', description: 'Hand tools, power tools, and maintenance equipment' },
    { name: 'Raw Materials', description: 'Steel, wood, plastic, and fabrication inputs' },
  ]

  const existingCats = await api.select('categories', '?select=id,name')
  const catMap = Object.fromEntries(existingCats.map((c) => [c.name, c.id]))
  let newCats = 0
  for (const cat of categoryDefs) {
    if (catMap[cat.name]) continue
    const [inserted] = await api.insert('categories', cat)
    catMap[inserted.name] = inserted.id
    newCats++
  }
  console.log(`  OK ${Object.keys(catMap).length} total categories (${newCats} added)`)

  // ── 2. Warehouses ──────────────────────────────────────────────────────────
  console.log('Inserting warehouses...')
  const warehouseDefs = [
    { name: 'Main Warehouse', code: 'WH-MAIN', address: '12 Industrial Blvd, Zone A', is_active: true },
    { name: 'Secondary Storage', code: 'WH-SEC', address: '45 Logistics Park, Bay 3', is_active: true },
    { name: 'Production Floor', code: 'WH-PROD', address: '12 Industrial Blvd, Zone B', is_active: true },
  ]

  const existingWhs = await api.select('warehouses', '?select=id,code')
  const whMap = Object.fromEntries(existingWhs.map((w) => [w.code, w.id]))
  let newWhs = 0
  for (const wh of warehouseDefs) {
    if (whMap[wh.code]) continue
    const [inserted] = await api.insert('warehouses', wh)
    whMap[inserted.code] = inserted.id
    newWhs++
  }
  console.log(`  OK ${Object.keys(whMap).length} total warehouses (${newWhs} added)`)

  // ── 3. Locations (live schema uses barcode, not code) ──────────────────────
  console.log('Inserting locations...')
  const locationDefs = [
    { warehouse_code: 'WH-MAIN', name: 'Receiving Dock', barcode: 'RCV-01', is_active: true },
    { warehouse_code: 'WH-MAIN', name: 'Aisle A - Shelf 1', barcode: 'A-01', is_active: true },
    { warehouse_code: 'WH-MAIN', name: 'Aisle A - Shelf 2', barcode: 'A-02', is_active: true },
    { warehouse_code: 'WH-MAIN', name: 'Aisle B - Shelf 1', barcode: 'B-01', is_active: true },
    { warehouse_code: 'WH-MAIN', name: 'Aisle B - Shelf 2', barcode: 'B-02', is_active: true },
    { warehouse_code: 'WH-MAIN', name: 'Shipping Dock', barcode: 'SHP-01', is_active: true },
    { warehouse_code: 'WH-SEC', name: 'Bay 1', barcode: 'BAY-01', is_active: true },
    { warehouse_code: 'WH-SEC', name: 'Bay 2', barcode: 'BAY-02', is_active: true },
    { warehouse_code: 'WH-PROD', name: 'Production Rack A', barcode: 'PROD-A', is_active: true },
    { warehouse_code: 'WH-PROD', name: 'Production Rack B', barcode: 'PROD-B', is_active: true },
  ]

  const existingLocs = await api.select('locations', '?select=id,warehouse_id,name,barcode')
  const locByKey = new Map(existingLocs.map((l) => [`${l.warehouse_id}:${l.name}`, l.id]))
  const locMap = {}
  let newLocs = 0

  for (const { warehouse_code, ...rest } of locationDefs) {
    const warehouseId = whMap[warehouse_code]
    if (!warehouseId) continue
    const key = `${warehouseId}:${rest.name}`
    if (locByKey.has(key)) {
      locMap[rest.barcode] = locByKey.get(key)
      continue
    }
    const [inserted] = await api.insert('locations', { ...rest, warehouse_id: warehouseId })
    locMap[rest.barcode] = inserted.id
    locByKey.set(key, inserted.id)
    newLocs++
  }
  console.log(`  OK ${Object.keys(locMap).length} seeded locations (${newLocs} added)`)

  // ── 4. Products ────────────────────────────────────────────────────────────
  console.log('Inserting products...')
  const productDefs = [
    { sku: 'ELC-001', name: 'Wireless Mouse', category: 'Electronics', unit_of_measure: 'each', cost_price: 12.5, sale_price: 24.99, min_stock_level: 10, max_stock_level: 200 },
    { sku: 'ELC-002', name: 'USB-C Cable 2m', category: 'Electronics', unit_of_measure: 'each', cost_price: 3.0, sale_price: 9.99, min_stock_level: 20, max_stock_level: 500 },
    { sku: 'ELC-003', name: 'Mechanical Keyboard', category: 'Electronics', unit_of_measure: 'each', cost_price: 45.0, sale_price: 89.99, min_stock_level: 5, max_stock_level: 100 },
    { sku: 'ELC-004', name: 'HDMI Cable 1.5m', category: 'Electronics', unit_of_measure: 'each', cost_price: 4.0, sale_price: 12.99, min_stock_level: 15, max_stock_level: 300 },
    { sku: 'OFC-001', name: 'A4 Copy Paper (500 sh)', category: 'Office Supplies', unit_of_measure: 'box', cost_price: 4.5, sale_price: 8.99, min_stock_level: 50, max_stock_level: 1000 },
    { sku: 'OFC-002', name: 'Ballpoint Pens (12pk)', category: 'Office Supplies', unit_of_measure: 'box', cost_price: 2.0, sale_price: 5.99, min_stock_level: 30, max_stock_level: 500 },
    { sku: 'OFC-003', name: 'Sticky Notes (6pk)', category: 'Office Supplies', unit_of_measure: 'box', cost_price: 1.5, sale_price: 4.49, min_stock_level: 20, max_stock_level: 400 },
    { sku: 'FRN-001', name: 'Office Chair', category: 'Furniture', unit_of_measure: 'each', cost_price: 120.0, sale_price: 249.99, min_stock_level: 3, max_stock_level: 50 },
    { sku: 'FRN-002', name: 'Standing Desk', category: 'Furniture', unit_of_measure: 'each', cost_price: 250.0, sale_price: 499.99, min_stock_level: 5, max_stock_level: 30 },
    { sku: 'PKG-001', name: 'Shipping Box Small', category: 'Packaging', unit_of_measure: 'each', cost_price: 0.75, sale_price: 1.99, min_stock_level: 100, max_stock_level: 2000 },
    { sku: 'PKG-002', name: 'Bubble Wrap Roll 30ft', category: 'Packaging', unit_of_measure: 'each', cost_price: 5.0, sale_price: 12.99, min_stock_level: 20, max_stock_level: 200 },
    { sku: 'PKG-003', name: 'Packing Tape 2"', category: 'Packaging', unit_of_measure: 'each', cost_price: 1.5, sale_price: 3.99, min_stock_level: 50, max_stock_level: 500 },
    { sku: 'TLS-001', name: 'Power Drill', category: 'Tools', unit_of_measure: 'each', cost_price: 60.0, sale_price: 119.99, min_stock_level: 2, max_stock_level: 30 },
    { sku: 'TLS-002', name: 'Wrench Set (8pc)', category: 'Tools', unit_of_measure: 'each', cost_price: 25.0, sale_price: 54.99, min_stock_level: 5, max_stock_level: 60 },
    { sku: 'RAW-001', name: 'Steel Rods (1m)', category: 'Raw Materials', unit_of_measure: 'each', cost_price: 8.0, sale_price: 15.99, min_stock_level: 50, max_stock_level: 1000 },
    { sku: 'RAW-002', name: 'Plywood Sheet 18mm', category: 'Raw Materials', unit_of_measure: 'each', cost_price: 18.0, sale_price: 34.99, min_stock_level: 20, max_stock_level: 300 },
  ]

  const existingProds = await api.select('products', '?select=id,sku')
  const prodMap = Object.fromEntries(existingProds.map((p) => [p.sku, p.id]))
  let newProds = 0
  for (const { category, ...rest } of productDefs) {
    if (prodMap[rest.sku]) continue
    const [inserted] = await api.insert('products', {
      ...rest,
      category_id: catMap[category] || null,
      is_active: true,
    })
    prodMap[inserted.sku] = inserted.id
    newProds++
  }
  console.log(`  OK ${Object.keys(prodMap).length} total products (${newProds} added)`)

  // ── 5. Stock ───────────────────────────────────────────────────────────────
  console.log('Inserting stock...')
  const stockEntries = [
    // Main Warehouse
    { sku: 'ELC-001', loc: 'A-01', qty: 85 },
    { sku: 'ELC-002', loc: 'A-01', qty: 220 },
    { sku: 'ELC-003', loc: 'A-02', qty: 32 },
    { sku: 'ELC-004', loc: 'A-02', qty: 160 },
    { sku: 'OFC-001', loc: 'B-01', qty: 340 },
    { sku: 'OFC-002', loc: 'B-01', qty: 8 }, // below min_stock_level (30)
    { sku: 'OFC-003', loc: 'B-02', qty: 95 },
    { sku: 'FRN-001', loc: 'A-01', qty: 12 },
    { sku: 'FRN-002', loc: 'B-02', qty: 1 }, // below min_stock_level (5)
    { sku: 'PKG-001', loc: 'B-01', qty: 850 },
    { sku: 'PKG-002', loc: 'B-02', qty: 45 },
    { sku: 'PKG-003', loc: 'B-02', qty: 180 },
    // Secondary Storage
    { sku: 'PKG-001', loc: 'BAY-01', qty: 500 },
    { sku: 'PKG-002', loc: 'BAY-01', qty: 120 },
    { sku: 'PKG-003', loc: 'BAY-02', qty: 240 },
    { sku: 'RAW-001', loc: 'BAY-01', qty: 420 },
    { sku: 'RAW-002', loc: 'BAY-02', qty: 70 },
    // Production Floor
    { sku: 'TLS-001', loc: 'PROD-A', qty: 14 },
    { sku: 'TLS-002', loc: 'PROD-A', qty: 22 },
    { sku: 'RAW-001', loc: 'PROD-B', qty: 80 },
    { sku: 'RAW-002', loc: 'PROD-B', qty: 25 },
  ]

  const existingStock = await api.select('stock', '?select=product_id,location_id')
  const stockKeys = new Set(existingStock.map((s) => `${s.product_id}:${s.location_id}`))
  let newStock = 0

  for (const { sku, loc, qty } of stockEntries) {
    const productId = prodMap[sku]
    const locationId = locMap[loc]
    if (!productId || !locationId) continue
    const key = `${productId}:${locationId}`
    if (stockKeys.has(key)) continue
    await api.insert('stock', {
      product_id: productId,
      location_id: locationId,
      quantity: qty,
      reserved_quantity: 0,
    })
    stockKeys.add(key)
    newStock++
  }
  console.log(`  OK ${newStock} stock records added`)

  // ── 6. Stock Operations, Lines & Ledger ────────────────────────────────────
  console.log('Inserting stock operations...')
  const now = new Date()
  const daysAgo = (d) => new Date(now.getTime() - d * 86400000).toISOString()
  const daysAhead = (d) => new Date(now.getTime() + d * 86400000).toISOString()

  const ops = [
    {
      op: {
        reference: 'RCP-SEED-001',
        operation_type: 'receipt',
        status: 'done',
        destination_location_id: locMap['RCV-01'],
        completed_date: daysAgo(5),
        notes: 'Initial electronics delivery from TechSupplier Inc.',
        created_by: userId,
      },
      lines: [
        { sku: 'ELC-001', qty_planned: 85, qty_done: 85 },
        { sku: 'ELC-002', qty_planned: 220, qty_done: 220 },
        { sku: 'ELC-003', qty_planned: 32, qty_done: 32 },
      ],
      ledger: [
        { sku: 'ELC-001', loc: 'A-01', change: 85, after: 85, type: 'receipt' },
        { sku: 'ELC-002', loc: 'A-01', change: 220, after: 220, type: 'receipt' },
        { sku: 'ELC-003', loc: 'A-02', change: 32, after: 32, type: 'receipt' },
      ],
    },
    {
      op: {
        reference: 'RCP-SEED-002',
        operation_type: 'receipt',
        status: 'confirmed',
        destination_location_id: locMap['RCV-01'],
        scheduled_date: daysAhead(2),
        notes: 'Office supplies restock',
        created_by: userId,
      },
      lines: [
        { sku: 'OFC-001', qty_planned: 300, qty_done: 0 },
        { sku: 'OFC-002', qty_planned: 150, qty_done: 0 },
      ],
      ledger: [],
    },
    {
      op: {
        reference: 'DLV-SEED-001',
        operation_type: 'delivery',
        status: 'done',
        source_location_id: locMap['SHP-01'],
        completed_date: daysAgo(2),
        notes: 'Customer order delivered to XYZ Ltd',
        created_by: userId,
      },
      lines: [
        { sku: 'PKG-001', qty_planned: 100, qty_done: 100 },
        { sku: 'PKG-002', qty_planned: 15, qty_done: 15 },
      ],
      ledger: [
        { sku: 'PKG-001', loc: 'B-01', change: -100, after: 850, type: 'delivery' },
        { sku: 'PKG-002', loc: 'B-02', change: -15, after: 45, type: 'delivery' },
      ],
    },
    {
      op: {
        reference: 'DLV-SEED-002',
        operation_type: 'delivery',
        status: 'confirmed',
        source_location_id: locMap['SHP-01'],
        scheduled_date: daysAhead(1),
        notes: 'Customer order: ABC Corp',
        created_by: userId,
      },
      lines: [
        { sku: 'ELC-001', qty_planned: 10, qty_done: 0 },
        { sku: 'ELC-004', qty_planned: 20, qty_done: 0 },
      ],
      ledger: [],
    },
    {
      op: {
        reference: 'TRF-SEED-001',
        operation_type: 'transfer',
        status: 'draft',
        source_location_id: locMap['BAY-01'],
        destination_location_id: locMap['PROD-B'],
        scheduled_date: daysAhead(3),
        notes: 'Transfer raw materials to production floor',
        created_by: userId,
      },
      lines: [
        { sku: 'RAW-001', qty_planned: 100, qty_done: 0 },
        { sku: 'RAW-002', qty_planned: 30, qty_done: 0 },
      ],
      ledger: [],
    },
    {
      op: {
        reference: 'ADJ-SEED-001',
        operation_type: 'adjustment',
        status: 'done',
        destination_location_id: locMap['B-01'],
        completed_date: daysAgo(1),
        notes: 'Physical count correction - damaged pen boxes removed',
        created_by: userId,
      },
      lines: [{ sku: 'OFC-002', qty_planned: -8, qty_done: -8 }],
      ledger: [{ sku: 'OFC-002', loc: 'B-01', change: -8, after: 8, type: 'adjustment' }],
    },
  ]

  const existingOps = await api.select('stock_operations', '?select=id,reference')
  const opRefs = new Set(existingOps.map((o) => o.reference))
  let newOps = 0
  let newLedger = 0

  for (const { op, lines, ledger } of ops) {
    if (opRefs.has(op.reference)) continue
    const [opRow] = await api.insert('stock_operations', op)
    opRefs.add(op.reference)
    newOps++

    const lineRows = lines
      .map((l) => ({
        operation_id: opRow.id,
        product_id: prodMap[l.sku],
        quantity_planned: l.qty_planned,
        quantity_done: l.qty_done,
      }))
      .filter((l) => l.product_id)
    if (lineRows.length > 0) {
      await api.insert('operation_lines', lineRows)
    }

    const ledgerRows = ledger
      .map((entry) => ({
        product_id: prodMap[entry.sku],
        location_id: locMap[entry.loc],
        operation_id: opRow.id,
        quantity_change: entry.change,
        quantity_after: entry.after,
        movement_type: entry.type,
        reference: op.reference,
        created_by: userId,
      }))
      .filter((r) => r.product_id && r.location_id)
    if (ledgerRows.length > 0) {
      await api.insert('stock_ledger', ledgerRows)
      newLedger += ledgerRows.length
    }
  }

  console.log(`  OK ${newOps} operations added, ${newLedger} ledger entries added`)
  console.log('\nSeed complete!\n')
}

seed().catch((err) => {
  console.error('Seed failed:', err.message)
  process.exit(1)
})
