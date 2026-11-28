import 'server-only';
import { q } from './db';

export type MoveFilter = { type?: string; q?: string; from?: string; to?: string };

export function movementQuery(f: MoveFilter, limit: number, offset = 0) {
  const type = ['receive', 'ship', 'transfer', 'adjust'].includes(f.type ?? '') ? f.type! : '';
  const from = /^\d{4}-\d{2}-\d{2}$/.test(f.from ?? '') ? f.from! : null;
  const to = /^\d{4}-\d{2}-\d{2}$/.test(f.to ?? '') ? f.to! : null;
  return q(`
    SELECT m.*, p.sku, p.name, fl.code AS from_code, tl.code AS to_code, u.name AS user_name
    FROM movements m JOIN products p ON p.id=m.product_id
    LEFT JOIN locations fl ON fl.id=m.from_location_id LEFT JOIN locations tl ON tl.id=m.to_location_id
    LEFT JOIN users u ON u.id=m.user_id
    WHERE ($1='' OR m.type=$1) AND ($2='' OR p.sku ILIKE '%'||$2||'%' OR p.name ILIKE '%'||$2||'%' OR m.reference ILIKE '%'||$2||'%')
      AND ($3::date IS NULL OR m.created_at >= $3::date) AND ($4::date IS NULL OR m.created_at < $4::date + 1)
    ORDER BY m.created_at DESC, m.id DESC LIMIT $5 OFFSET $6`,
    [type, f.q?.trim() ?? '', from, to, limit, offset]);
}
