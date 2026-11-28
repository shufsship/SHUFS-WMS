import { notFound } from 'next/navigation';
import { pool, q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { Flash } from '@/components/Flash';
import { Badge, BtnLink, Empty, PageHeader, SP, fmtDate } from '@/components/ui';
import { productOptions } from '@/lib/lookups';
import { allocateOrder } from '@/lib/stock';
import { addOrderLine, cancelOrder, removeOrderLine, shipOrder } from '../actions';

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const [o] = await q(`SELECT o.*, w.code AS wh, w.name AS wh_name, u.name AS created_by_name FROM orders o
    JOIN warehouses w ON w.id=o.warehouse_id LEFT JOIN users u ON u.id=o.created_by WHERE o.id=$1`, [Number(id) || 0]);
  if (!o) notFound();
  const lines = await q(`SELECT ol.*, p.sku, p.name, p.unit,
      (SELECT coalesce(sum(s.qty),0) FROM stock s JOIN locations l ON l.id=s.location_id WHERE s.product_id=ol.product_id AND l.warehouse_id=$2)::int AS available
    FROM order_lines ol JOIN products p ON p.id=ol.product_id WHERE ol.order_id=$1 ORDER BY ol.id`, [o.id, o.warehouse_id]);
  const isOpen = o.status === 'open';
  const products = isOpen ? await productOptions() : [];
  const alloc = isOpen && lines.length ? await allocateOrder(pool, o.id) : null;
  const shipped = !isOpen ? await q(`SELECT m.qty, p.sku, p.name, l.code AS loc FROM movements m JOIN products p ON p.id=m.product_id
    LEFT JOIN locations l ON l.id=m.from_location_id WHERE m.type='ship' AND m.reference=$1 ORDER BY p.sku, l.code`, [o.ref]) : [];
  const Hidden = () => <input type="hidden" name="order_id" value={o.id} />;
  return (
    <>
      <PageHeader title={`Order ${o.ref}`}>
        <BtnLink href="/orders" kind="secondary">← Orders</BtnLink>
        {isOpen && <form action={cancelOrder} className="inline"><Hidden /><button className="btn danger">Cancel order</button></form>}
        {isOpen && lines.length > 0 && alloc && alloc.short.length === 0 && <form action={shipOrder} className="inline"><Hidden /><button className="btn ok">✔ Confirm picked &amp; ship</button></form>}
      </PageHeader>
      <Flash sp={sp} />
      <div className="card row">
        <div><Badge v={o.status} /></div>
        <div><span className="muted">Warehouse:</span> {o.wh} · {o.wh_name}</div>
        <div><span className="muted">Customer:</span> {o.customer || '—'}</div>
        <div><span className="muted">Created:</span> {fmtDate(o.created_at)} by {o.created_by_name ?? '—'}</div>
        {o.shipped_at && <div><span className="muted">Shipped:</span> {fmtDate(o.shipped_at)}</div>}
        {o.notes && <div><span className="muted">Notes:</span> {o.notes}</div>}
      </div>
      {isOpen && (
        <div className="card"><h2>Add item</h2>
          <form action={addOrderLine} className="cols"><Hidden />
            <label>Product<select name="product_id" required defaultValue=""><option value="" disabled>Choose…</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.sku} · {p.name}</option>)}</select></label>
            <label>Qty<input name="qty" type="number" min="1" required /></label>
            <button className="btn primary">Add line</button>
          </form>
        </div>)}
      <div className="card"><h2>Items</h2>
        {lines.length === 0 ? <Empty>No items yet.</Empty> : (
          <table><thead><tr><th>SKU</th><th>Name</th><th className="num">Ordered</th>{isOpen && <th className="num">Available in {o.wh}</th>}<th></th></tr></thead>
            <tbody>{lines.map((l) => (
              <tr key={l.id}><td>{l.sku}</td><td>{l.name}</td><td className="num">{l.qty} {l.unit}</td>
                {isOpen && <td className={`num ${l.available < l.qty ? 'low' : ''}`}>{l.available}</td>}
                <td className="num">{isOpen && <form action={removeOrderLine} className="inline"><Hidden /><input type="hidden" name="line_id" value={l.id} /><button className="btn danger sm">Remove</button></form>}</td></tr>))}</tbody></table>)}
      </div>
      {alloc && (
        <div className="card"><h2>📋 Pick list</h2>
          {alloc.short.length > 0 && <div className="flash error">Not enough stock to ship: {alloc.short.map((s) => `${s.sku} (need ${s.need}, have ${s.have})`).join(', ')}. Receive more or reduce the quantity.</div>}
          {alloc.picks.length > 0 && (
            <table><thead><tr><th>Location</th><th>SKU</th><th>Name</th><th className="num">Pick qty</th></tr></thead>
              <tbody>{[...alloc.picks].sort((a, b) => a.loc.localeCompare(b.loc)).map((p, i) => (
                <tr key={i}><td><strong>{p.loc}</strong></td><td>{p.sku}</td><td>{p.name}</td><td className="num">{p.qty}</td></tr>))}</tbody></table>)}
        </div>)}
      {shipped.length > 0 && (
        <div className="card"><h2>Picked from</h2>
          <table><thead><tr><th>Location</th><th>SKU</th><th>Name</th><th className="num">Qty</th></tr></thead>
            <tbody>{shipped.map((s, i) => <tr key={i}><td>{s.loc ?? '—'}</td><td>{s.sku}</td><td>{s.name}</td><td className="num">{s.qty}</td></tr>)}</tbody></table>
        </div>)}
    </>
  );
}
