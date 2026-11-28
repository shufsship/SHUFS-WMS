import 'server-only';
import { q } from './db';

export const productOptions = () => q<{ id: number; sku: string; name: string }>('SELECT id, sku, name FROM products ORDER BY sku');
export const warehouseOptions = () => q<{ id: number; code: string; name: string }>('SELECT id, code, name FROM warehouses ORDER BY code');
export const locationOptions = (warehouseId?: number) =>
  q<{ id: number; code: string; wh: string; warehouse_id: number }>(
    `SELECT l.id, l.code, w.code AS wh, l.warehouse_id FROM locations l JOIN warehouses w ON w.id=l.warehouse_id
     WHERE $1::int IS NULL OR l.warehouse_id=$1 ORDER BY w.code, l.code`, [warehouseId ?? null]);
