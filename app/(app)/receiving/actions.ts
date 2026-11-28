'use server';
import { randomUUID } from 'node:crypto';
import { q, tx } from '@/lib/db';
import { act, int, str, UserError } from '@/lib/actions-util';
import { moveStock } from '@/lib/stock';

export async function createReceipt(fd: FormData) {
  return act(null, '/receiving', async (u) => {
    const given = str(fd, 'ref', false).toUpperCase();
    const id = await tx(async (c) => {
      const r = await c.query(
        'INSERT INTO receipts (ref, supplier, warehouse_id, notes, created_by) VALUES ($1,$2,$3,$4,$5) RETURNING id',
        [given || `TMP-${randomUUID()}`, str(fd, 'supplier', false), int(fd, 'warehouse_id'), str(fd, 'notes', false), u.id]);
      const id = r.rows[0].id;
      if (!given) await c.query('UPDATE receipts SET ref=$1 WHERE id=$2', [`RCV-${String(id).padStart(5, '0')}`, id]);
      return id;
    });
    return `/receiving/${id}`;
  }, 'Receipt created. Add the items you expect.');
}

async function draft(id: number) {
  const [r] = await q('SELECT * FROM receipts WHERE id=$1', [id]);
  if (!r) throw new UserError('Receipt not found');
  if (r.status !== 'draft') throw new UserError(`This receipt is already ${r.status}`);
  return r;
}

export async function addReceiptLine(fd: FormData) {
  const id = int(fd, 'receipt_id');
  return act(null, `/receiving/${id}`, async () => {
    const r = await draft(id);
    const loc = int(fd, 'location_id');
    const [l] = await q('SELECT 1 FROM locations WHERE id=$1 AND warehouse_id=$2', [loc, r.warehouse_id]);
    if (!l) throw new UserError('Choose a location in this receipt\'s warehouse');
    await q('INSERT INTO receipt_lines (receipt_id, product_id, location_id, qty) VALUES ($1,$2,$3,$4)',
      [id, int(fd, 'product_id'), loc, int(fd, 'qty', { min: 1 })]);
  }, 'Line added');
}

export async function removeReceiptLine(fd: FormData) {
  const id = int(fd, 'receipt_id');
  return act(null, `/receiving/${id}`, async () => {
    await draft(id);
    await q('DELETE FROM receipt_lines WHERE id=$1 AND receipt_id=$2', [int(fd, 'line_id'), id]);
  }, 'Line removed');
}

export async function receiveReceipt(fd: FormData) {
  const id = int(fd, 'receipt_id');
  return act(null, `/receiving/${id}`, async (u) => {
    await tx(async (c) => {
      const r = await c.query('SELECT * FROM receipts WHERE id=$1 FOR UPDATE', [id]);
      if (r.rows[0]?.status !== 'draft') throw new UserError('This receipt is not open');
      const lines = await c.query('SELECT * FROM receipt_lines WHERE receipt_id=$1', [id]);
      if (lines.rows.length === 0) throw new UserError('Add at least one line first');
      for (const l of lines.rows) {
        await moveStock(c, { type: 'receive', productId: l.product_id, to: l.location_id, qty: l.qty, reference: r.rows[0].ref, userId: u.id });
      }
      await c.query("UPDATE receipts SET status='received', received_at=now() WHERE id=$1", [id]);
    });
  }, 'Goods received into stock');
}

export async function cancelReceipt(fd: FormData) {
  const id = int(fd, 'receipt_id');
  return act(null, `/receiving/${id}`, async () => {
    await draft(id);
    await q("UPDATE receipts SET status='cancelled' WHERE id=$1", [id]);
  }, 'Receipt cancelled');
}
