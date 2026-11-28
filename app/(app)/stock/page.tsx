import Link from 'next/link';
import { q } from '@/lib/db';
import { can, requireUser } from '@/lib/auth';
import { Flash } from '@/components/Flash';
import { Empty, PageHeader, SP, fmtMoney } from '@/components/ui';
import { locationOptions, productOptions, warehouseOptions } from '@/lib/lookups';
import { adjustStock, transferStock } from './actions';

export default async function Stock({ searchParams }: { searchParams: SP }) {
  const user = await requireUser();
  const sp = await searchParams;
  const wh = Number(sp.warehouse) || null;
  const loc = Number(sp.location) || null;
  const search = sp.q?.trim() ?? '';
  const rows = await q(`
    SELECT s.qty, p.id AS pid, p.sku, p.name, p.unit, p.unit_cost, l.id AS lid, l.code AS loc, w.code AS wh
    FROM stock s JOIN products p ON p.id=s.product_id JOIN locations l ON l.id=s.location_id JOIN warehouses w ON w.id=l.warehouse_id
    WHERE s.qty > 0 AND ($1::int IS NULL OR w.id=$1) AND ($2::int IS NULL OR l.id=$2)
      AND ($3 = '' OR p.sku ILIKE '%'||$3||'%' OR p.name ILIKE '%'||$3||'%')
    ORDER BY w.code, l.code, p.sku`, [wh, loc, search]);
  const [products, warehouses, locations] = await Promise.all([productOptions(), warehouseOptions(), locationOptions()]);
  const units = rows.reduce((a, r) => a + r.qty, 0);
  const value = rows.reduce((a, r) => a + r.qty * Number(r.unit_cost), 0);
  const ProductSelect = () => (
    <label>Product<select name="product_id" required defaultValue=""><option value="" disabled>Choose…</option>
      {products.map((p) => <option key={p.id} value={p.id}>{p.sku} · {p.name}</option>)}</select></label>);
  const LocSelect = ({ name, label }: { name: string; label: string }) => (
    <label>{label}<select name={name} required defaultValue=""><option value="" disabled>Choose…</option>
      {locations.map((l) => <option key={l.id} value={l.id}>{l.wh} / {l.code}</option>)}</select></label>);
  const qs = new URLSearchParams(Object.entries({ warehouse: sp.warehouse ?? '', location: sp.location ?? '', q: search }).filter(([, v]) => v)).toString();

  return (
    <>
      <PageHeader title="Stock levels"><a className="btn secondary" href={`/api/export/stock${qs ? '?' + qs : ''}`}>⬇ Export CSV</a></PageHeader>
      <Flash sp={sp} />
      <div className="grid two">
        <div className="card"><h2>🔁 Transfer between locations</h2>
          <form action={transferStock} className="cols">
            <ProductSelect /><LocSelect name="from_location_id" label="From" /><LocSelect name="to_location_id" label="To" />
            <label>Qty<input name="qty" type="number" min="1" required /></label>
            <label>Reference<input name="reference" placeholder="optional" /></label>
            <button className="btn primary">Transfer</button>
          </form></div>
        {can.adjustStock(user) && (
          <div className="card"><h2>✏️ Stock count / adjustment</h2>
            <form action={adjustStock} className="cols">
              <ProductSelect /><LocSelect name="location_id" label="Location" />
              <label>Counted qty<input name="new_qty" type="number" min="0" required /></label>
              <label>Reason<input name="reason" required placeholder="e.g. Cycle count, damaged" /></label>
              <button className="btn primary">Set quantity</button>
            </form></div>)}
      </div>
      <div className="card">
        <form className="filters">
          <select name="warehouse" defaultValue={sp.warehouse ?? ''}><option value="">All warehouses</option>
            {warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} · {w.name}</option>)}</select>
          <select name="location" defaultValue={sp.location ?? ''}><option value="">All locations</option>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.wh} / {l.code}</option>)}</select>
          <input name="q" defaultValue={search} placeholder="SKU or name" />
          <button className="btn secondary">Filter</button>
        </form>
        <p className="muted small">{rows.length} rows · {units.toLocaleString()} units · value {fmtMoney(value)}</p>
        {rows.length === 0 ? <Empty>No stock matches. Receive goods on the Receiving page to add stock.</Empty> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Warehouse</th><th>Location</th><th>SKU</th><th>Name</th><th className="num">Qty</th><th className="num">Value</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={`${r.pid}-${r.lid}`}><td>{r.wh}</td><td>{r.loc}</td><td><Link href={`/products/${r.pid}`}>{r.sku}</Link></td>
                <td>{r.name}</td><td className="num">{r.qty} {r.unit}</td><td className="num">{fmtMoney(r.qty * Number(r.unit_cost))}</td></tr>))}</tbody>
          </table></div>)}
      </div>
    </>
  );
}
