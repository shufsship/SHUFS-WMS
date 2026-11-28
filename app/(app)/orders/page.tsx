import Link from 'next/link';
import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { Flash } from '@/components/Flash';
import { Badge, Empty, PageHeader, SP, fmtDate } from '@/components/ui';
import { warehouseOptions } from '@/lib/lookups';
import { createOrder } from './actions';

export default async function Orders({ searchParams }: { searchParams: SP }) {
  await requireUser();
  const sp = await searchParams;
  const status = ['open', 'shipped', 'cancelled'].includes(sp.status ?? '') ? sp.status! : '';
  const rows = await q(`
    SELECT r.*, w.code AS wh, (SELECT coalesce(sum(qty),0) FROM order_lines WHERE order_id=r.id)::int AS units,
      (SELECT count(*) FROM order_lines WHERE order_id=r.id)::int AS lines
    FROM orders r JOIN warehouses w ON w.id=r.warehouse_id WHERE $1='' OR r.status=$1 ORDER BY r.created_at DESC LIMIT 200`, [status]);
  const warehouses = await warehouseOptions();
  return (
    <>
      <PageHeader title="Inbound orders" />
      <Flash sp={sp} />
      <div className="card"><h2>New order</h2>
        {warehouses.length === 0 ? <Empty>Create a warehouse first.</Empty> : (
          <form action={createOrder} className="cols">
            <label>Reference<input name="ref" placeholder="auto (ORD-…) or PO number" /></label>
            <label>Customer<input name="customer" /></label>
            <label>Warehouse<select name="warehouse_id" required>{warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} · {w.name}</option>)}</select></label>
            <label>Notes<input name="notes" /></label>
            <button className="btn primary">Create order</button>
          </form>)}
      </div>
      <div className="card">
        <div className="filters">{['', 'open', 'shipped', 'cancelled'].map((s) => (
          <Link key={s} href={s ? `/orders?status=${s}` : '/orders'} className={`btn sm ${status === s ? 'primary' : 'secondary'}`}>{s || 'all'}</Link>))}</div>
        {rows.length === 0 ? <Empty>No orders.</Empty> : (
          <div className="table-wrap"><table><thead><tr><th>Ref</th><th>Customer</th><th>Warehouse</th><th>Status</th><th className="num">Lines</th><th className="num">Units</th><th>Created</th><th>Shipped</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id}><td><Link href={`/orders/${r.id}`}>{r.ref}</Link></td><td>{r.customer}</td><td>{r.wh}</td><td><Badge v={r.status} /></td>
                <td className="num">{r.lines}</td><td className="num">{r.units}</td><td className="small">{fmtDate(r.created_at)}</td><td className="small">{fmtDate(r.shipped_at)}</td></tr>))}</tbody></table></div>)}
      </div>
    </>
  );
}
