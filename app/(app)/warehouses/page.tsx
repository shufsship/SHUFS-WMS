import Link from 'next/link';
import { q } from '@/lib/db';
import { can, requireUser } from '@/lib/auth';
import { Flash } from '@/components/Flash';
import { Empty, PageHeader, SP } from '@/components/ui';
import { createWarehouse } from './actions';

export default async function Warehouses({ searchParams }: { searchParams: SP }) {
  const user = await requireUser();
  const sp = await searchParams;
  const rows = await q(`
    SELECT w.*, (SELECT count(*) FROM locations l WHERE l.warehouse_id=w.id)::int AS locs,
      (SELECT coalesce(sum(s.qty),0) FROM stock s JOIN locations l ON l.id=s.location_id WHERE l.warehouse_id=w.id)::int AS units
    FROM warehouses w ORDER BY w.code`);
  return (
    <>
      <PageHeader title="Warehouses" />
      <Flash sp={sp} />
      {can.editMasterData(user) && (
        <div className="card"><details><summary>+ Add warehouse</summary>
          <form action={createWarehouse} className="cols" style={{ marginTop: 12 }}>
            <label>Code<input name="code" required placeholder="e.g. KHI1" /></label>
            <label>Name<input name="name" required /></label>
            <label>Address<input name="address" /></label>
            <button className="btn primary">Create warehouse</button>
          </form></details></div>)}
      <div className="card">
        {rows.length === 0 ? <Empty>No warehouses yet. Add one to start tracking stock.</Empty> : (
          <table><thead><tr><th>Code</th><th>Name</th><th>Address</th><th className="num">Locations</th><th className="num">Units</th></tr></thead>
            <tbody>{rows.map((w) => (
              <tr key={w.id}><td><Link href={`/warehouses/${w.id}`}>{w.code}</Link></td><td>{w.name}</td><td>{w.address}</td>
                <td className="num">{w.locs}</td><td className="num">{w.units}</td></tr>))}</tbody></table>)}
      </div>
    </>
  );
}
