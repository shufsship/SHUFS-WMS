import Link from 'next/link';
import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { Flash } from '@/components/Flash';
import { Badge, Empty, PageHeader, SP, fmtDate, fmtMoney } from '@/components/ui';

export default async function Dashboard({ searchParams }: { searchParams: SP }) {
  const user = await requireUser();
  const sp = await searchParams;
  const [k] = await q(`
    SELECT
      (SELECT count(*) FROM products)::int AS products,
      (SELECT count(*) FROM warehouses)::int AS warehouses,
      (SELECT coalesce(sum(qty),0) FROM stock)::int AS units,
      (SELECT coalesce(sum(s.qty * p.unit_cost),0) FROM stock s JOIN products p ON p.id=s.product_id) AS value,
      (SELECT count(*) FROM receipts WHERE status='draft')::int AS open_receipts,
      (SELECT count(*) FROM orders WHERE status='open')::int AS open_orders`);
  const low = await q(`
    SELECT p.id, p.sku, p.name, p.reorder_level, coalesce(sum(s.qty),0)::int AS qty
    FROM products p LEFT JOIN stock s ON s.product_id=p.id
    GROUP BY p.id HAVING coalesce(sum(s.qty),0) <= p.reorder_level AND p.reorder_level > 0
    ORDER BY qty ASC LIMIT 10`);
  const recent = await q(`
    SELECT m.*, p.sku, fl.code AS from_code, tl.code AS to_code, u.name AS user_name
    FROM movements m JOIN products p ON p.id=m.product_id
    LEFT JOIN locations fl ON fl.id=m.from_location_id
    LEFT JOIN locations tl ON tl.id=m.to_location_id
    LEFT JOIN users u ON u.id=m.user_id
    ORDER BY m.created_at DESC LIMIT 10`);

  return (
    <>
      <PageHeader title={`Welcome, ${user.name.split(' ')[0]}`} />
      <Flash sp={sp} />
      <div className="grid kpi">
        <Kpi l="Products" v={k.products} href="/products" />
        <Kpi l="Warehouses" v={k.warehouses} href="/warehouses" />
        <Kpi l="Units in stock" v={k.units.toLocaleString()} href="/stock" />
        <Kpi l="Inventory value" v={fmtMoney(k.value)} href="/reports" />
        <Kpi l="Receipts to receive" v={k.open_receipts} href="/receiving" />
        <Kpi l="Orders to ship" v={k.open_orders} href="/orders" />
      </div>
      <div className="grid two">
        <div className="card">
          <h2>⚠️ Low stock</h2>
          {low.length === 0 ? <Empty>No products are at or below their reorder level.</Empty> : (
            <table><thead><tr><th>SKU</th><th>Name</th><th className="num">On hand</th><th className="num">Reorder at</th></tr></thead>
              <tbody>{low.map((r) => (
                <tr key={r.id}><td><Link href={`/products/${r.id}`}>{r.sku}</Link></td><td>{r.name}</td>
                  <td className="num low">{r.qty}</td><td className="num">{r.reorder_level}</td></tr>))}
              </tbody></table>)}
        </div>
        <div className="card">
          <h2>Recent movements</h2>
          {recent.length === 0 ? <Empty>No stock movements yet.</Empty> : (
            <table><thead><tr><th>When</th><th>Type</th><th>SKU</th><th className="num">Qty</th><th>Route</th></tr></thead>
              <tbody>{recent.map((m) => (
                <tr key={m.id}><td className="small">{fmtDate(m.created_at)}</td><td><Badge v={m.type} /></td><td>{m.sku}</td>
                  <td className="num">{m.qty}</td><td className="small">{m.from_code ?? '—'} → {m.to_code ?? '—'}</td></tr>))}
              </tbody></table>)}
        </div>
      </div>
    </>
  );
}

function Kpi({ l, v, href }: { l: string; v: React.ReactNode; href: string }) {
  return <Link href={href} className="card" style={{ color: 'inherit', textDecoration: 'none' }}><div className="l">{l}</div><div className="v">{v}</div></Link>;
}
