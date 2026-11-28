import { notFound } from 'next/navigation';
import { q } from '@/lib/db';
import { can, requireUser } from '@/lib/auth';
import { Flash } from '@/components/Flash';
import { Badge, BtnLink, Empty, PageHeader, SP, fmtDate } from '@/components/ui';
import { ProductFields } from '@/components/ProductFields';
import { deleteProduct, updateProduct } from '../actions';

export default async function ProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const [p] = await q('SELECT * FROM products WHERE id=$1', [Number(id) || 0]);
  if (!p) notFound();
  const stock = await q(`
    SELECT s.qty, l.code, w.code AS wh FROM stock s JOIN locations l ON l.id=s.location_id JOIN warehouses w ON w.id=l.warehouse_id
    WHERE s.product_id=$1 AND s.qty > 0 ORDER BY w.code, l.code`, [p.id]);
  const moves = await q(`
    SELECT m.*, fl.code AS from_code, tl.code AS to_code, u.name AS user_name FROM movements m
    LEFT JOIN locations fl ON fl.id=m.from_location_id LEFT JOIN locations tl ON tl.id=m.to_location_id
    LEFT JOIN users u ON u.id=m.user_id WHERE m.product_id=$1 ORDER BY m.created_at DESC LIMIT 25`, [p.id]);
  const total = stock.reduce((a, s) => a + s.qty, 0);
  const editable = can.editMasterData(user);
  return (
    <>
      <PageHeader title={`${p.sku} · ${p.name}`}><BtnLink href="/products" kind="secondary">← Products</BtnLink></PageHeader>
      <Flash sp={sp} />
      <div className="grid two">
        <div className="card">
          <h2>Details</h2>
          <form action={updateProduct} className="cols">
            <input type="hidden" name="id" value={p.id} />
            <fieldset disabled={!editable} style={{ display: 'contents' }}><ProductFields p={p} /></fieldset>
            {editable && <button className="btn primary">Save changes</button>}
          </form>
          {editable && (
            <form action={deleteProduct} style={{ marginTop: 12 }}>
              <input type="hidden" name="id" value={p.id} />
              <button className="btn danger sm">Delete product</button>
            </form>)}
        </div>
        <div className="card">
          <h2>Stock by location ({total} {p.unit})</h2>
          {stock.length === 0 ? <Empty>Not in stock anywhere.</Empty> : (
            <table><thead><tr><th>Warehouse</th><th>Location</th><th className="num">Qty</th></tr></thead>
              <tbody>{stock.map((s, i) => <tr key={i}><td>{s.wh}</td><td>{s.code}</td><td className="num">{s.qty}</td></tr>)}</tbody></table>)}
        </div>
      </div>
      <div className="card">
        <h2>Recent movements</h2>
        {moves.length === 0 ? <Empty>No movements yet.</Empty> : (
          <div className="table-wrap"><table><thead><tr><th>When</th><th>Type</th><th className="num">Qty</th><th>From</th><th>To</th><th>Reference</th><th>By</th></tr></thead>
            <tbody>{moves.map((m) => (
              <tr key={m.id}><td className="small">{fmtDate(m.created_at)}</td><td><Badge v={m.type} /></td><td className="num">{m.qty}</td>
                <td>{m.from_code ?? '—'}</td><td>{m.to_code ?? '—'}</td><td>{m.reference}</td><td>{m.user_name ?? '—'}</td></tr>))}</tbody></table></div>)}
      </div>
    </>
  );
}
