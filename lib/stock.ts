import 'server-only';
import { PoolClient } from 'pg';
import { UserError } from './actions-util';

type Move = {
  type: 'receive' | 'ship' | 'transfer' | 'adjust';
  productId: number;
  from?: number | null;
  to?: number | null;
  qty: number;
  reference?: string;
  userId: number;
};

/** Moves stock between locations inside a transaction and logs the movement. */
export async function moveStock(c: PoolClient, m: Move) {
  if (m.qty <= 0) throw new UserError('Quantity must be greater than zero');
  if (m.from) {
    const r = await c.query(
      'SELECT qty FROM stock WHERE product_id=$1 AND location_id=$2 FOR UPDATE',
      [m.productId, m.from],
    );
    const have = r.rows[0]?.qty ?? 0;
    if (have < m.qty) {
      const p = await c.query('SELECT sku FROM products WHERE id=$1', [m.productId]);
      const l = await c.query('SELECT code FROM locations WHERE id=$1', [m.from]);
      throw new UserError(
        `Not enough ${p.rows[0]?.sku ?? 'stock'} in ${l.rows[0]?.code ?? 'location'}: have ${have}, need ${m.qty}`,
      );
    }
    await c.query('UPDATE stock SET qty = qty - $3 WHERE product_id=$1 AND location_id=$2', [m.productId, m.from, m.qty]);
  }
  if (m.to) {
    await c.query(
      `INSERT INTO stock (product_id, location_id, qty) VALUES ($1,$2,$3)
       ON CONFLICT (product_id, location_id) DO UPDATE SET qty = stock.qty + EXCLUDED.qty`,
      [m.productId, m.to, m.qty],
    );
  }
  await c.query(
    `INSERT INTO movements (type, product_id, from_location_id, to_location_id, qty, reference, user_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [m.type, m.productId, m.from ?? null, m.to ?? null, m.qty, m.reference ?? '', m.userId],
  );
}

/** Sets a location's quantity to an exact count (stock take) and logs the difference. */
export async function setStock(c: PoolClient, productId: number, locationId: number, newQty: number, reason: string, userId: number) {
  if (newQty < 0) throw new UserError('Quantity cannot be negative');
  const r = await c.query('SELECT qty FROM stock WHERE product_id=$1 AND location_id=$2 FOR UPDATE', [productId, locationId]);
  const old = r.rows[0]?.qty ?? 0;
  const diff = newQty - old;
  if (diff === 0) throw new UserError('Quantity is unchanged');
  await c.query(
    `INSERT INTO stock (product_id, location_id, qty) VALUES ($1,$2,$3)
     ON CONFLICT (product_id, location_id) DO UPDATE SET qty = EXCLUDED.qty`,
    [productId, locationId, newQty],
  );
  await c.query(
    `INSERT INTO movements (type, product_id, from_location_id, to_location_id, qty, reference, user_id)
     VALUES ('adjust',$1,$2,$3,$4,$5,$6)`,
    [productId, diff < 0 ? locationId : null, diff > 0 ? locationId : null, diff, reason, userId],
  );
}

type Queryable = { query: (text: string, params?: unknown[]) => Promise<{ rows: any[] }> }; // eslint-disable-line @typescript-eslint/no-explicit-any
export type PickRow = { line_id: number; product_id: number; sku: string; name: string; location_id: number; loc: string; qty: number };
export type Allocation = { picks: PickRow[]; short: { sku: string; need: number; have: number }[] };

/**
 * Plans which locations to pick each order line from, emptying the smallest
 * bins first so stock consolidates. Pass `lock` inside a transaction.
 */
export async function allocateOrder(c: Queryable, orderId: number, lock = false): Promise<Allocation> {
  const lines = (await c.query(
    `SELECT ol.id, ol.product_id, ol.qty, p.sku, p.name, o.warehouse_id FROM order_lines ol
     JOIN products p ON p.id=ol.product_id JOIN orders o ON o.id=ol.order_id WHERE ol.order_id=$1 ORDER BY ol.id`, [orderId])).rows;
  const picks: PickRow[] = [];
  const short: Allocation['short'] = [];
  const used = new Map<string, number>(); // product:location -> qty already allocated to earlier lines
  for (const line of lines) {
    const bins = (await c.query(
      `SELECT s.location_id, s.qty, l.code FROM stock s JOIN locations l ON l.id=s.location_id
       WHERE s.product_id=$1 AND l.warehouse_id=$2 AND s.qty > 0 ORDER BY s.qty ASC, l.code ${lock ? 'FOR UPDATE OF s' : ''}`,
      [line.product_id, line.warehouse_id])).rows;
    let need = line.qty;
    let have = 0;
    for (const b of bins) {
      const k = `${line.product_id}:${b.location_id}`;
      const avail = b.qty - (used.get(k) ?? 0);
      have += Math.max(avail, 0);
      if (need <= 0 || avail <= 0) continue;
      const take = Math.min(avail, need);
      picks.push({ line_id: line.id, product_id: line.product_id, sku: line.sku, name: line.name, location_id: b.location_id, loc: b.code, qty: take });
      used.set(k, (used.get(k) ?? 0) + take);
      need -= take;
    }
    if (need > 0) short.push({ sku: line.sku, need: line.qty, have });
  }
  return { picks, short };
}
