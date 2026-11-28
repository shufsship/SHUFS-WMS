// Adds sample warehouses, locations and products (only if there are no products yet).
import pg from 'pg';
const c = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined });
await c.connect();
const { rows } = await c.query('SELECT count(*)::int n FROM products');
if (rows[0].n > 0) { console.log('Products exist; skipping demo seed'); process.exit(0); }
const wh = [['MAIN', 'Main Warehouse', 'Industrial Area'], ['EAST', 'East Depot', 'East Zone']];
for (const [code, name, addr] of wh) {
  const w = await c.query('INSERT INTO warehouses (code,name,address) VALUES ($1,$2,$3) RETURNING id', [code, name, addr]);
  for (const l of ['RECEIVING', 'A-01-01', 'A-01-02', 'A-02-01', 'B-01-01', 'SHIPPING'])
    await c.query('INSERT INTO locations (warehouse_id, code) VALUES ($1,$2)', [w.rows[0].id, l]);
}
const products = [
  ['BOX-S', 'Carton box small', 'pcs', 0.5, 200], ['BOX-L', 'Carton box large', 'pcs', 1.2, 100],
  ['TAPE-48', 'Packing tape 48mm', 'roll', 1.8, 50], ['PAL-EU', 'Euro pallet', 'pcs', 12, 10],
  ['WRAP-500', 'Stretch wrap 500mm', 'roll', 9.5, 20], ['LBL-A6', 'Shipping labels A6 (500)', 'pack', 14, 5],
];
for (const p of products) await c.query('INSERT INTO products (sku,name,unit,unit_cost,reorder_level) VALUES ($1,$2,$3,$4,$5)', p);
console.log('Demo data added');
await c.end();
