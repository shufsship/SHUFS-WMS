'use server';
import { tx } from '@/lib/db';
import { MANAGERS } from '@/lib/auth';
import { act, int, str, UserError } from '@/lib/actions-util';
import { moveStock, setStock } from '@/lib/stock';

export async function transferStock(fd: FormData) {
  return act(null, '/stock', async (u) => {
    const from = int(fd, 'from_location_id'); const to = int(fd, 'to_location_id');
    if (from === to) throw new UserError('Pick two different locations');
    await tx((c) => moveStock(c, {
      type: 'transfer', productId: int(fd, 'product_id'), from, to,
      qty: int(fd, 'qty', { min: 1 }), reference: str(fd, 'reference', false), userId: u.id,
    }));
  }, 'Stock transferred');
}

export async function adjustStock(fd: FormData) {
  return act(MANAGERS, '/stock', async (u) => {
    await tx((c) => setStock(c, int(fd, 'product_id'), int(fd, 'location_id'), int(fd, 'new_qty', { min: 0 }),
      str(fd, 'reason'), u.id));
  }, 'Stock adjusted');
}
