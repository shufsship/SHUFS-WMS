'use server';
import { randomUUID } from 'node:crypto';
import { q, tx } from '@/lib/db';
import { act, int, str, UserError } from '@/lib/actions-util';
import { allocateOrder, moveStock } from '@/lib/stock';

export async function createOrder(fd: FormData) {
  return act(null, '/orders', async (u) => {
    const given = str(fd, 'ref', false).toUpperCase();
    const id = await tx(async (c) => {
      const r = await c.query(
        'INSERT INTO orders (ref, customer, warehouse_id, notes, created_by) VALUES ($1,$2,$3,$4,$5) RETURNING id',
        [given || `TMP-${randomUUID()}`, str(fd, 'customer', false), int(fd, 'warehouse_id'), str(fd, 'notes', false), u.id]);
      const id = r.rows[0].id;
      if (!given) await c.query('UPDATE orders SET ref=$1 WHERE id=$2', [`ORD-${String(id).padStart(5, '0')}`, id]);
      return id;
    });
    return `/orders/${id}`;
  }, 'Order created. Add the items to ship.');
}

async function open(id: number) {
  const [o] = await q('SELECT * FROM orders WHERE id=$1', [id]);
  if (!o) throw new UserError('Order not found');
  if (o.status !== 'open') throw new UserError(`This order is already ${o.status}`);
  return o;
}

export async function addOrderLine(fd: FormData) {
  const id = int(fd, 'order_id');
  return act(null, `/orders/${id}`, async () => {
    await open(id);
    await q('INSERT INTO order_lines (order_id, product_id, qty) VALUES ($1,$2,$3)', [id, int(fd, 'product_id'), int(fd, 'qty', { min: 1 })]);
  }, 'Line added');
}

export async function removeOrderLine(fd: FormData) {
  const id = int(fd, 'order_id');
  return act(null, `/orders/${id}`, async () => {
    await open(id);
    await q('DELETE FROM order_lines WHERE id=$1 AND order_id=$2', [int(fd, 'line_id'), id]);
  }, 'Line removed');
}

export async function shipOrder(fd: FormData) {
  const id = int(fd, 'order_id');
  return act(null, `/orders/${id}`, async (u) => {
    await tx(async (c) => {
      const o = await c.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [id]);
      if (o.rows[0]?.status !== 'open') throw new UserError('This order is not open');
      const { picks, short } = await allocateOrder(c, id, true);
      if (picks.length === 0 && short.length === 0) throw new UserError('Add at least one line first');
      if (short.length) throw new UserError('Not enough stock: ' + short.map((s) => `${s.sku} (need ${s.need}, have ${s.have})`).join(', '));
      for (const p of picks) {
        await moveStock(c, { type: 'ship', productId: p.product_id, from: p.location_id, qty: p.qty, reference: o.rows[0].ref, userId: u.id });
      }
      await c.query("UPDATE orders SET status='shipped', shipped_at=now() WHERE id=$1", [id]);
    });
  }, 'Order picked and shipped');
}

export async function cancelOrder(fd: FormData) {
  const id = int(fd, 'order_id');
  return act(null, `/orders/${id}`, async () => {
    await open(id);
    await q("UPDATE orders SET status='cancelled' WHERE id=$1", [id]);
  }, 'Order cancelled');
}
