'use server';
import { q } from '@/lib/db';
import { MANAGERS } from '@/lib/auth';
import { act, str, UserError } from '@/lib/actions-util';

export async function createWarehouse(fd: FormData) {
  return act(MANAGERS, '/warehouses', async () => {
    const [r] = await q('INSERT INTO warehouses (code,name,address) VALUES ($1,$2,$3) RETURNING id',
      [str(fd, 'code').toUpperCase(), str(fd, 'name'), str(fd, 'address', false)]);
    return `/warehouses/${r.id}`;
  }, 'Warehouse created');
}

export async function updateWarehouse(fd: FormData) {
  const id = Number(fd.get('id'));
  return act(MANAGERS, `/warehouses/${id}`, async () => {
    await q('UPDATE warehouses SET code=$1,name=$2,address=$3 WHERE id=$4',
      [str(fd, 'code').toUpperCase(), str(fd, 'name'), str(fd, 'address', false), id]);
  }, 'Warehouse updated');
}

export async function deleteWarehouse(fd: FormData) {
  const id = Number(fd.get('id'));
  return act(MANAGERS, `/warehouses/${id}`, async () => {
    const [s] = await q('SELECT coalesce(sum(s.qty),0)::int AS n FROM stock s JOIN locations l ON l.id=s.location_id WHERE l.warehouse_id=$1', [id]);
    if (s.n > 0) throw new UserError('Move or remove all stock before deleting this warehouse');
    await q('DELETE FROM warehouses WHERE id=$1', [id]);
    return '/warehouses';
  }, 'Warehouse deleted');
}

export async function addLocations(fd: FormData) {
  const wid = Number(fd.get('warehouse_id'));
  return act(MANAGERS, `/warehouses/${wid}`, async () => {
    // Accepts one code, or several separated by commas / new lines.
    const codes = str(fd, 'codes').split(/[\n,]+/).map((c) => c.trim().toUpperCase()).filter(Boolean);
    const desc = str(fd, 'description', false);
    for (const c of codes) {
      await q('INSERT INTO locations (warehouse_id,code,description) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [wid, c, desc]);
    }
  }, 'Locations added');
}

export async function deleteLocation(fd: FormData) {
  const wid = Number(fd.get('warehouse_id'));
  const id = Number(fd.get('id'));
  return act(MANAGERS, `/warehouses/${wid}`, async () => {
    const [s] = await q('SELECT coalesce(sum(qty),0)::int AS n FROM stock WHERE location_id=$1', [id]);
    if (s.n > 0) throw new UserError('That location still holds stock');
    await q('DELETE FROM locations WHERE id=$1 AND warehouse_id=$2', [id, wid]);
  }, 'Location removed');
}
