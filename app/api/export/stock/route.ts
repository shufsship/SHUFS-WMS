import { NextRequest } from 'next/server';
import { q } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { csvResponse, toCsv } from '@/lib/csv';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!(await getUser())) return new Response('Unauthorized', { status: 401 });
  const sp = req.nextUrl.searchParams;
  const rows = await q(`
    SELECT w.code AS wh, l.code AS loc, p.sku, p.name, s.qty, p.unit, p.unit_cost, s.qty*p.unit_cost AS value
    FROM stock s JOIN products p ON p.id=s.product_id JOIN locations l ON l.id=s.location_id JOIN warehouses w ON w.id=l.warehouse_id
    WHERE s.qty > 0 AND ($1::int IS NULL OR w.id=$1) AND ($2::int IS NULL OR l.id=$2)
      AND ($3 = '' OR p.sku ILIKE '%'||$3||'%' OR p.name ILIKE '%'||$3||'%')
    ORDER BY w.code, l.code, p.sku`, [Number(sp.get('warehouse')) || null, Number(sp.get('location')) || null, sp.get('q')?.trim() ?? '']);
  return csvResponse('stock.csv', toCsv(
    ['Warehouse', 'Location', 'SKU', 'Name', 'Qty', 'Unit', 'Unit cost', 'Value'],
    rows.map((r) => [r.wh, r.loc, r.sku, r.name, r.qty, r.unit, r.unit_cost, r.value])));
}
