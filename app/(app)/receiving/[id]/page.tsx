import { notFound } from 'next/navigation';
import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { Flash } from '@/components/Flash';
import { Badge, BtnLink, Empty, PageHeader, SP, fmtDate } from '@/components/ui';
import { locationOptions, productOptions } from '@/lib/lookups';
import { addReceiptLine, cancelReceipt, receiveReceipt, removeReceiptLine } from '../actions';

export default async function ReceiptPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const [r] = await q(`SELECT r.*, w.code AS wh, w.name AS wh_name, u.name AS created_by_name FROM receipts r
    JOIN warehouses w ON w.id=r.warehouse_id LEFT JOIN users u ON u.id=r.created_by WHERE r.id=$1`, [Number(id) || 0]);
  if (!r) notFound();
  const lines = await q(`SELECT rl.*, p.sku, p.name, p.unit, l.code AS loc FROM receipt_lines rl
    JOIN products p ON p.id=rl.product_id JOIN locations l ON l.id=rl.location_id WHERE rl.receipt_id=$1 ORDER BY rl.id`, [r.id]);
  const isDraft = r.status === 'draft';
  const [products, locations] = isDraft ? await Promise.all([productOptions(), locationOptions(r.warehouse_id)]) : [[], []];
  const Hidden = () => <input type="hidden" name="receipt_id" value={r.id} />;
  return (
    <>
      <PageHeader title={`Receipt ${r.ref}`}>
        <BtnLink href="/receiving" kind="secondary">← Receiving</BtnLink>
        {isDraft && <form action={cancelReceipt} className="inline"><Hidden /><button className="btn danger">Cancel receipt</button></form>}
        {isDraft && lines.length > 0 && <form action={receiveReceipt} className="inline"><Hidden /><button className="btn ok">✔ Receive all into stock</button></form>}
      </PageHeader>
      <Flash sp={sp} />
      <div className="card row">
        <div><Badge v={r.status} /></div>
        <div><span className="muted">Warehouse:</span> {r.wh} · {r.wh_name}</div>
        <div><span className="muted">Supplier:</span> {r.supplier || '—'}</div>
        <div><span className="muted">Created:</span> {fmtDate(r.created_at)} by {r.created_by_name ?? '—'}</div>
        {r.received_at && <div><span className="muted">Received:</span> {fmtDate(r.received_at)}</div>}
        {r.notes && <div><span className="muted">Notes:</span> {r.notes}</div>}
      </div>
      {isDraft && (
        <div className="card"><h2>Add item</h2>
          {locations.length === 0 ? <Empty>This warehouse has no locations yet. Add some on the Warehouses page.</Empty> : (
            <form action={addReceiptLine} className="cols"><Hidden />
              <label>Product<select name="product_id" required defaultValue=""><option value="" disabled>Choose…</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.sku} · {p.name}</option>)}</select></label>
              <label>Qty<input name="qty" type="number" min="1" required /></label>
              <label>Put away to<select name="location_id" required>{locations.map((l) => <option key={l.id} value={l.id}>{l.code}</option>)}</select></label>
              <button className="btn primary">Add line</button>
            </form>)}
        </div>)}
      <div className="card"><h2>Items</h2>
        {lines.length === 0 ? <Empty>No items yet.</Empty> : (
          <table><thead><tr><th>SKU</th><th>Name</th><th className="num">Qty</th><th>Location</th><th></th></tr></thead>
            <tbody>{lines.map((l) => (
              <tr key={l.id}><td>{l.sku}</td><td>{l.name}</td><td className="num">{l.qty} {l.unit}</td><td>{l.loc}</td>
                <td className="num">{isDraft && <form action={removeReceiptLine} className="inline"><Hidden /><input type="hidden" name="line_id" value={l.id} /><button className="btn danger sm">Remove</button></form>}</td></tr>))}</tbody></table>)}
      </div>
    </>
  );
}
