import Link from 'next/link';
import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { Empty, PageHeader, SP, fmtMoney } from '@/components/ui';

export default async function Reports({ searchParams }: { searchParams: SP }) {
  await requireUser();
  const sp = await searchParams;
  const days = [7, 30, 90, 365].includes(Number(sp.days)) ? Number(sp.days) : 30;
  const [byWh, summary, top, low, dead] = await Promise.all([
    q(`SELECT w.code, w.name, coalesce(sum(s.qty),0)::int AS units, coalesce(sum(s.qty*p.unit_cost),0) AS value,
         count(DISTINCT s.product_id) FILTER (WHERE s.qty>0)::int AS skus
       FROM warehouses w LEFT JOIN locations l ON l.warehouse_id=w.id LEFT JOIN stock s ON s.location_id=l.id
       LEFT JOIN products p ON p.id=s.product_id GROUP BY w.id ORDER BY w.code`),
    q(`SELECT type, count(*)::int AS n, coalesce(sum(abs(qty)),0)::int AS units FROM movements
       WHERE created_at >= now() - make_interval(days => $1) GROUP BY type ORDER BY type`, [days]),
    q(`SELECT p.id, p.sku, p.name, sum(m.qty)::int AS units FROM movements m JOIN products p ON p.id=m.product_id
       WHERE m.type='ship' AND m.created_at >= now() - make_interval(days => $1) GROUP BY p.id ORDER BY units DESC LIMIT 10`, [days]),
    q(`SELECT p.id, p.sku, p.name, p.reorder_level, coalesce(sum(s.qty),0)::int AS qty FROM products p
       LEFT JOIN stock s ON s.product_id=p.id GROUP BY p.id
       HAVING p.reorder_level > 0 AND coalesce(sum(s.qty),0) <= p.reorder_level ORDER BY qty`),
    q(`SELECT p.id, p.sku, p.name, sum(s.qty)::int AS qty FROM products p JOIN stock s ON s.product_id=p.id
       WHERE NOT EXISTS (SELECT 1 FROM movements m WHERE m.product_id=p.id AND m.type='ship' AND m.created_at >= now() - make_interval(days => $1))
       GROUP BY p.id HAVING sum(s.qty) > 0 ORDER BY qty DESC LIMIT 15`, [days]),
  ]);
  const totalUnits = byWh.reduce((a, r) => a + r.units, 0);
  const totalValue = byWh.reduce((a, r) => a + Number(r.value), 0);
  return (
    <>
      <PageHeader title="Reports">
        {[7, 30, 90, 365].map((d) => <Link key={d} className={`btn sm ${d === days ? 'primary' : 'secondary'}`} href={`/reports?days=${d}`}>Last {d} days</Link>)}
      </PageHeader>
      <div className="card"><h2>Inventory by warehouse</h2>
        {byWh.length === 0 ? <Empty>No warehouses.</Empty> : (
          <table><thead><tr><th>Warehouse</th><th className="num">SKUs</th><th className="num">Units</th><th className="num">Value</th></tr></thead>
            <tbody>{byWh.map((r) => <tr key={r.code}><td>{r.code} · {r.name}</td><td className="num">{r.skus}</td><td className="num">{r.units.toLocaleString()}</td><td className="num">{fmtMoney(r.value)}</td></tr>)}
              <tr><td><strong>Total</strong></td><td></td><td className="num"><strong>{totalUnits.toLocaleString()}</strong></td><td className="num"><strong>{fmtMoney(totalValue)}</strong></td></tr></tbody></table>)}
      </div>
      <div className="grid two">
        <div className="card"><h2>Activity, last {days} days</h2>
          {summary.length === 0 ? <Empty>No activity in this period.</Empty> : (
            <table><thead><tr><th>Type</th><th className="num">Movements</th><th className="num">Units</th></tr></thead>
              <tbody>{summary.map((r) => <tr key={r.type}><td>{r.type}</td><td className="num">{r.n}</td><td className="num">{r.units}</td></tr>)}</tbody></table>)}
        </div>
        <div className="card"><h2>Top shipped products</h2>
          {top.length === 0 ? <Empty>Nothing shipped in this period.</Empty> : (
            <table><thead><tr><th>SKU</th><th>Name</th><th className="num">Units</th></tr></thead>
              <tbody>{top.map((r) => <tr key={r.id}><td><Link href={`/products/${r.id}`}>{r.sku}</Link></td><td>{r.name}</td><td className="num">{r.units}</td></tr>)}</tbody></table>)}
        </div>
        <div className="card"><h2>Reorder needed</h2>
          {low.length === 0 ? <Empty>Everything is above its reorder level.</Empty> : (
            <table><thead><tr><th>SKU</th><th>Name</th><th className="num">On hand</th><th className="num">Reorder at</th></tr></thead>
              <tbody>{low.map((r) => <tr key={r.id}><td><Link href={`/products/${r.id}`}>{r.sku}</Link></td><td>{r.name}</td><td className="num low">{r.qty}</td><td className="num">{r.reorder_level}</td></tr>)}</tbody></table>)}
        </div>
        <div className="card"><h2>Slow movers (in stock, not shipped in {days} days)</h2>
          {dead.length === 0 ? <Empty>None.</Empty> : (
            <table><thead><tr><th>SKU</th><th>Name</th><th className="num">On hand</th></tr></thead>
              <tbody>{dead.map((r) => <tr key={r.id}><td><Link href={`/products/${r.id}`}>{r.sku}</Link></td><td>{r.name}</td><td className="num">{r.qty}</td></tr>)}</tbody></table>)}
        </div>
      </div>
    </>
  );
}
