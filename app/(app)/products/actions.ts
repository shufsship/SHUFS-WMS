'use server';
import { q } from '@/lib/db';
import { MANAGERS } from '@/lib/auth';
import { act, int, num, str } from '@/lib/actions-util';

function fields(fd: FormData) {
  return [
    str(fd, 'sku').toUpperCase(), str(fd, 'name'), str(fd, 'description', false), str(fd, 'unit', false) || 'pcs',
    num(fd, 'unit_cost'), int(fd, 'reorder_level', { min: 0, required: false }), str(fd, 'barcode', false),
  ];
}

export async function createProduct(fd: FormData) {
  return act(MANAGERS, '/products', async () => {
    const [r] = await q(
      `INSERT INTO products (sku,name,description,unit,unit_cost,reorder_level,barcode) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      fields(fd));
    return `/products/${r.id}`;
  }, 'Product created');
}

export async function updateProduct(fd: FormData) {
  const id = Number(fd.get('id'));
  return act(MANAGERS, `/products/${id}`, async () => {
    await q(`UPDATE products SET sku=$1,name=$2,description=$3,unit=$4,unit_cost=$5,reorder_level=$6,barcode=$7 WHERE id=$8`,
      [...fields(fd), id]);
  }, 'Product updated');
}

export async function deleteProduct(fd: FormData) {
  const id = Number(fd.get('id'));
  return act(MANAGERS, `/products/${id}`, async () => {
    await q('DELETE FROM products WHERE id=$1', [id]);
    return '/products';
  }, 'Product deleted');
}
