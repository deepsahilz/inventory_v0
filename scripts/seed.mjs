// seed.mjs - Seed script for CoreInventory
// Usage: node scripts/seed.mjs
//
// Uses the SUPABASE_SERVICE_ROLE_KEY from .env to bypass RLS.
// Run this once to populate the database with realistic dummy data.

import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
config({ path: resolve(__dirname, '../.env') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

// ─── Helpers ────────────────────────────────────────────────────────────────

function ref(prefix) {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,6).toUpperCase()}`
}

async function upsert(table, data, conflictKey = 'id') {
  const { data: result, error } = await supabase
    .from(table)
    .upsert(data, { onConflict: conflictKey, ignoreDuplicates: true })
    .select()
  if (error) {
    // Try plain insert (conflict key may differ)
    const { data: ins, error: e2 } = await supabase.from(table).insert(data).select()
    if (e2) { console.warn(`  ⚠ ${table}:`, e2.message); return [] }
    return ins || []
  }
  return result || []
}

// ─── Seed ────────────────────────────────────────────────────────────────────

async function seed() {
  console.log('\n🌱 Seeding CoreInventory database...\n')

  // ── 1. Categories ──────────────────────────────────────────────────────────
  console.log('📦 Inserting categories...')
  const { data: cats } = await supabase
    .from('categories')
    .upsert([
      { name: 'Electronics',     description: 'Electronic devices, components, and accessories' },
      { name: 'Office Supplies', description: 'Stationery, paper, and general office materials' },
      { name: 'Furniture',       description: 'Desks, chairs, shelving, and storage units' },
      { name: 'Packaging',       description: 'Boxes, tape, bubble wrap, and packing materials' },
      { name: 'Tools',           description: 'Hand tools, power tools, and maintenance equipment' },
      { name: 'Raw Materials',   description: 'Steel, wood, plastic, and fabrication inputs' },
    ], { onConflict: 'name', ignoreDuplicates: true })
    .select()
  const catMap = Object.fromEntries((cats || []).map(c => [c.name, c.id]))
  console.log(`  ✓ ${Object.keys(catMap).length} categories`)

  // ── 2. Warehouses ──────────────────────────────────────────────────────────
  console.log('🏭 Inserting warehouses...')
  const { data: whs } = await supabase
    .from('warehouses')
    .upsert([
      { name: 'Main Warehouse',       code: 'WH-MAIN', address: '12 Industrial Blvd, Zone A', is_active: true },
      { name: 'Secondary Storage',    code: 'WH-SEC',  address: '45 Logistics Park, Bay 3',  is_active: true },
      { name: 'Production Floor',     code: 'WH-PROD', address: '12 Industrial Blvd, Zone B', is_active: true },
    ], { onConflict: 'code', ignoreDuplicates: true })
    .select()
  const whMap = Object.fromEntries((whs || []).map(w => [w.code, w.id]))
  console.log(`  ✓ ${Object.keys(whMap).length} warehouses`)

  // ── 3. Locations ───────────────────────────────────────────────────────────
  console.log('📍 Inserting locations...')
  const locationDefs = [
    // Main warehouse
    { warehouse_code: 'WH-MAIN', name: 'Receiving Dock',      code: 'RCV-01',  is_active: true },
    { warehouse_code: 'WH-MAIN', name: 'Aisle A – Shelf 1',   code: 'A-01',    is_active: true },
    { warehouse_code: 'WH-MAIN', name: 'Aisle A – Shelf 2',   code: 'A-02',    is_active: true },
    { warehouse_code: 'WH-MAIN', name: 'Aisle B – Shelf 1',   code: 'B-01',    is_active: true },
    { warehouse_code: 'WH-MAIN', name: 'Aisle B – Shelf 2',   code: 'B-02',    is_active: true },
    { warehouse_code: 'WH-MAIN', name: 'Shipping Dock',        code: 'SHP-01',  is_active: true },
    // Secondary storage
    { warehouse_code: 'WH-SEC',  name: 'Bay 1',                code: 'BAY-01',  is_active: true },
    { warehouse_code: 'WH-SEC',  name: 'Bay 2',                code: 'BAY-02',  is_active: true },
    // Production
    { warehouse_code: 'WH-PROD', name: 'Production Rack A',    code: 'PROD-A',  is_active: true },
    { warehouse_code: 'WH-PROD', name: 'Production Rack B',    code: 'PROD-B',  is_active: true },
  ]

  const locRows = locationDefs
    .filter(l => whMap[l.warehouse_code])
    .map(({ warehouse_code, ...rest }) => ({ ...rest, warehouse_id: whMap[warehouse_code] }))

  // Insert one by one to gracefully handle duplicates
  const locMap = {}
  for (const loc of locRows) {
    const { data: existing } = await supabase
      .from('locations')
      .select('id, code')
      .eq('warehouse_id', loc.warehouse_id)
      .eq('code', loc.code)
      .maybeSingle()
    if (existing) { locMap[loc.code] = existing.id; continue }
    const { data: ins } = await supabase.from('locations').insert(loc).select('id, code').single()
    if (ins) locMap[loc.code] = ins.id
  }
  console.log(`  ✓ ${Object.keys(locMap).length} locations`)

  // ── 4. Products ────────────────────────────────────────────────────────────
  console.log('🛒 Inserting products...')
  const productDefs = [
    { sku: 'ELC-001', name: 'Wireless Mouse',         category: 'Electronics',     unit_of_measure: 'each', cost_price: 12.50, sale_price: 24.99, min_stock_level: 10, max_stock_level: 200 },
    { sku: 'ELC-002', name: 'USB-C Cable 2m',          category: 'Electronics',     unit_of_measure: 'each', cost_price: 3.00,  sale_price: 9.99,  min_stock_level: 20, max_stock_level: 500 },
    { sku: 'ELC-003', name: 'Mechanical Keyboard',     category: 'Electronics',     unit_of_measure: 'each', cost_price: 45.00, sale_price: 89.99, min_stock_level: 5,  max_stock_level: 100 },
    { sku: 'ELC-004', name: 'HDMI Cable 1.5m',         category: 'Electronics',     unit_of_measure: 'each', cost_price: 4.00,  sale_price: 12.99, min_stock_level: 15, max_stock_level: 300 },
    { sku: 'OFC-001', name: 'A4 Copy Paper (500 sh)',  category: 'Office Supplies', unit_of_measure: 'box',  cost_price: 4.50,  sale_price: 8.99,  min_stock_level: 50, max_stock_level: 1000 },
    { sku: 'OFC-002', name: 'Ballpoint Pens (12pk)',   category: 'Office Supplies', unit_of_measure: 'box',  cost_price: 2.00,  sale_price: 5.99,  min_stock_level: 30, max_stock_level: 500 },
    { sku: 'OFC-003', name: 'Sticky Notes (6pk)',      category: 'Office Supplies', unit_of_measure: 'box',  cost_price: 1.50,  sale_price: 4.49,  min_stock_level: 20, max_stock_level: 400 },
    { sku: 'FRN-001', name: 'Office Chair',            category: 'Furniture',       unit_of_measure: 'each', cost_price: 120.00,sale_price: 249.99,min_stock_level: 3,  max_stock_level: 50 },
    { sku: 'FRN-002', name: 'Standing Desk',           category: 'Furniture',       unit_of_measure: 'each', cost_price: 250.00,sale_price: 499.99,min_stock_level: 2,  max_stock_level: 30 },
    { sku: 'PKG-001', name: 'Shipping Box Small',      category: 'Packaging',       unit_of_measure: 'each', cost_price: 0.75,  sale_price: 1.99,  min_stock_level: 100,max_stock_level: 2000 },
    { sku: 'PKG-002', name: 'Bubble Wrap Roll 30ft',   category: 'Packaging',       unit_of_measure: 'each', cost_price: 5.00,  sale_price: 12.99, min_stock_level: 20, max_stock_level: 200 },
    { sku: 'PKG-003', name: 'Packing Tape 2"',         category: 'Packaging',       unit_of_measure: 'each', cost_price: 1.50,  sale_price: 3.99,  min_stock_level: 50, max_stock_level: 500 },
    { sku: 'TLS-001', name: 'Power Drill',             category: 'Tools',           unit_of_measure: 'each', cost_price: 60.00, sale_price: 119.99,min_stock_level: 2,  max_stock_level: 30 },
    { sku: 'TLS-002', name: 'Wrench Set (8pc)',        category: 'Tools',           unit_of_measure: 'each', cost_price: 25.00, sale_price: 54.99, min_stock_level: 5,  max_stock_level: 60 },
    { sku: 'RAW-001', name: 'Steel Rods (1m)',         category: 'Raw Materials',   unit_of_measure: 'each', cost_price: 8.00,  sale_price: 15.99, min_stock_level: 50, max_stock_level: 1000 },
    { sku: 'RAW-002', name: 'Plywood Sheet 18mm',      category: 'Raw Materials',   unit_of_measure: 'each', cost_price: 18.00, sale_price: 34.99, min_stock_level: 20, max_stock_level: 300 },
  ]

  const prodRows = productDefs.map(({ category, ...rest }) => ({
    ...rest,
    category_id: catMap[category] || null,
    is_active: true,
    description: null,
    barcode: null,
    image_url: null,
    max_stock_level: rest.max_stock_level,
  }))

  const prodMap = {}
  for (const prod of prodRows) {
    const { data: existing } = await supabase
      .from('products').select('id, sku').eq('sku', prod.sku).maybeSingle()
    if (existing) { prodMap[prod.sku] = existing.id; continue }
    const { data: ins } = await supabase.from('products').insert(prod).select('id, sku').single()
    if (ins) prodMap[prod.sku] = ins.id
  }
  console.log(`  ✓ ${Object.keys(prodMap).length} products`)

  // ── 5. Stock ───────────────────────────────────────────────────────────────
  console.log('📊 Inserting stock...')
  const stockEntries = [
    // Main warehouse A shelves – most products
    { sku: 'ELC-001', loc: 'A-01', qty: 85 },
    { sku: 'ELC-002', loc: 'A-01', qty: 220 },
    { sku: 'ELC-003', loc: 'A-02', qty: 32 },
    { sku: 'ELC-004', loc: 'A-02', qty: 160 },
    { sku: 'OFC-001', loc: 'B-01', qty: 340 },
    { sku: 'OFC-002', loc: 'B-01', qty: 8 },   // below min – triggers alert
    { sku: 'OFC-003', loc: 'B-02', qty: 95 },
    { sku: 'FRN-001', loc: 'A-01', qty: 12 },
    { sku: 'FRN-002', loc: 'B-02', qty: 1 },   // below min – triggers alert
    { sku: 'PKG-001', loc: 'B-01', qty: 850 },
    { sku: 'PKG-002', loc: 'B-02', qty: 45 },
    { sku: 'PKG-003', loc: 'B-02', qty: 180 },
    { sku: 'TLS-001', loc: 'A-02', qty: 8 },
    { sku: 'TLS-002', loc: 'A-02', qty: 14 },
    // Secondary storage
    { sku: 'RAW-001', loc: 'BAY-01', qty: 420 },
    { sku: 'RAW-002', loc: 'BAY-02', qty: 70 },
    { sku: 'PKG-001', loc: 'BAY-01', qty: 500 },
    // Production
    { sku: 'RAW-001', loc: 'PROD-A', qty: 80 },
    { sku: 'RAW-002', loc: 'PROD-A', qty: 25 },
  ]

  let stockCount = 0
  for (const { sku, loc, qty } of stockEntries) {
    const pid = prodMap[sku], lid = locMap[loc]
    if (!pid || !lid) continue
    const { data: existing } = await supabase
      .from('stock').select('id').eq('product_id', pid).eq('location_id', lid).maybeSingle()
    if (existing) continue
    const { error } = await supabase.from('stock').insert({ product_id: pid, location_id: lid, quantity: qty, reserved_quantity: 0 })
    if (!error) stockCount++
  }
  console.log(`  ✓ ${stockCount} stock records`)

  // ── 6. Stock Operations ────────────────────────────────────────────────────
  console.log('📋 Inserting stock operations...')

  const ops = [
    {
      op: { reference: ref('RCP'), operation_type: 'receipt', status: 'done', destination_location_id: locMap['RCV-01'], notes: 'Initial stock from TechSupplier Inc.' },
      lines: [
        { sku: 'ELC-001', qty_planned: 100, qty_done: 100 },
        { sku: 'ELC-002', qty_planned: 200, qty_done: 200 },
        { sku: 'ELC-003', qty_planned: 50, qty_done: 50 },
      ],
    },
    {
      op: { reference: ref('RCP'), operation_type: 'receipt', status: 'confirmed', destination_location_id: locMap['RCV-01'], notes: 'Office supplies restock' },
      lines: [
        { sku: 'OFC-001', qty_planned: 300, qty_done: 0 },
        { sku: 'OFC-002', qty_planned: 150, qty_done: 0 },
        { sku: 'OFC-003', qty_planned: 200, qty_done: 0 },
      ],
    },
    {
      op: { reference: ref('RCP'), operation_type: 'receipt', status: 'draft', destination_location_id: locMap['BAY-01'], notes: 'Raw materials bulk order' },
      lines: [
        { sku: 'RAW-001', qty_planned: 500, qty_done: 0 },
        { sku: 'RAW-002', qty_planned: 100, qty_done: 0 },
      ],
    },
    {
      op: { reference: ref('DLV'), operation_type: 'delivery', status: 'confirmed', source_location_id: locMap['SHP-01'], notes: 'Customer order: ABC Corp' },
      lines: [
        { sku: 'ELC-001', qty_planned: 10, qty_done: 0 },
        { sku: 'ELC-004', qty_planned: 20, qty_done: 0 },
      ],
    },
    {
      op: { reference: ref('DLV'), operation_type: 'delivery', status: 'done', source_location_id: locMap['SHP-01'], notes: 'Delivered to XYZ Ltd' },
      lines: [
        { sku: 'PKG-001', qty_planned: 100, qty_done: 100 },
        { sku: 'PKG-002', qty_planned: 10, qty_done: 10 },
      ],
    },
    {
      op: { reference: ref('TRF'), operation_type: 'transfer', status: 'done', source_location_id: locMap['RCV-01'], destination_location_id: locMap['A-01'], notes: 'Move electronics to shelf' },
      lines: [
        { sku: 'ELC-001', qty_planned: 85, qty_done: 85 },
        { sku: 'ELC-003', qty_planned: 32, qty_done: 32 },
      ],
    },
    {
      op: { reference: ref('TRF'), operation_type: 'transfer', status: 'draft', source_location_id: locMap['BAY-01'], destination_location_id: locMap['PROD-A'], notes: 'Transfer raw materials to production' },
      lines: [
        { sku: 'RAW-001', qty_planned: 100, qty_done: 0 },
        { sku: 'RAW-002', qty_planned: 30, qty_done: 0 },
      ],
    },
    {
      op: { reference: ref('ADJ'), operation_type: 'adjustment', status: 'done', destination_location_id: locMap['B-01'], notes: 'Physical count correction – found 8 damaged pens' },
      lines: [
        { sku: 'OFC-002', qty_planned: -8, qty_done: -8 },
      ],
    },
  ]

  let opCount = 0
  for (const { op, lines } of ops) {
    // Skip if any required location is missing
    if ((op.source_location_id === undefined && op.destination_location_id === undefined)) continue

    const { data: opRow, error: opErr } = await supabase
      .from('stock_operations').insert(op).select('id').single()
    if (opErr) { console.warn('  ⚠ op:', opErr.message); continue }

    const lineRows = lines
      .map(l => ({ operation_id: opRow.id, product_id: prodMap[l.sku], quantity_planned: l.qty_planned, quantity_done: l.qty_done }))
      .filter(l => l.product_id)

    if (lineRows.length) {
      const { error: lineErr } = await supabase.from('operation_lines').insert(lineRows)
      if (lineErr) console.warn('  ⚠ lines:', lineErr.message)
    }
    opCount++
  }
  console.log(`  ✓ ${opCount} operations`)

  console.log('\n✅ Seed complete!\n')
  console.log('Summary:')
  console.log('  • 6 categories')
  console.log('  • 3 warehouses + 10 locations')
  console.log('  • 16 products across all categories')
  console.log('  • Stock in multiple locations (2 products below min stock level)')
  console.log('  • 8 operations (receipts, deliveries, transfers, adjustment)\n')
}

seed().catch(err => { console.error('❌ Seed failed:', err); process.exit(1) })
