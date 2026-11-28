import Link from 'next/link';
import { notFound } from 'next/navigation';
import { q } from '@/lib/db';
import { can, requireUser } from '@/lib/auth';
import { Flash } from '@/components/Flash';
import { BtnLink, Empty, PageHeader, SP } from '@/components/ui';
import { addLocations, deleteLocation, deleteWarehouse, updateWarehouse } from '../actions';

export default async function WarehousePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const [w] = await q('SELECT * FROM warehouses WHERE id=$1', [Number(id) || 0]);
  if (!w) notFound();
  const locs = await q(`
    SELECT l.*, coalesce(sum(s.qty),0)::int AS units, count(s.product_id) FILTER (WHERE s.qty>0)::int AS skus
    FROM locations l LEFT JOIN stock s ON s.location_id=l.id WHERE l.warehouse_id=$1 GROUP BY l.id ORDER BY l.code`, [w.id]);
  const editable = can.editMasterData(user);
  return (
    <>
      <PageHeader title={`${w.code} · ${w.name}`}><BtnLink href="/warehouses" kind="secondary">← Warehouses</BtnLink></PageHeader>
      <Flash sp={sp} />
      <div className="grid two">
        <div className="card">
          <h2>Details</h2>
          <form action={updateWarehouse} className="stack">
            <input type="hidden" name="id" value={w.id} />
            <fieldset disabled={!editable} style={{ display: 'contents' }}>
              <label>Code<input name="code" required defaultValue={w.code} /></label>
              <label>Name<input name="name" required defaultValue={w.name} /></label>
              <label>Address<input name="address" defaultValue={w.address} /></label>
            </fieldset>
            {editable && <button className="btn primary">Save</button>}
          </form>
          {editable && <form action={deleteWarehouse} style={{ marginTop: 12 }}><input type="hidden" name="id" value={w.id} /><button className="btn danger sm">Delete warehouse</button></form>}
        </div>
        {editable && (
          <div className="card">
            <h2>Add locations / bins</h2>
            <form action={addLocations} className="stack">
              <input type="hidden" name="warehouse_id" value={w.id} />
              <label>Location codes (comma or one per line)<textarea name="codes" rows={4} required placeholder={'A-01-01\nA-01-02\nRECEIVING'} /></label>
              <label>Description (optional)<input name="description" placeholder="e.g. Aisle A, rack 1" /></label>
              <button className="btn primary">Add locations</button>
            </form>
          </div>)}
      </div>
      <div className="card">
        <h2>Locations ({locs.length})</h2>
        {locs.length === 0 ? <Empty>No locations yet.</Empty> : (
          <table><thead><tr><th>Code</th><th>Description</th><th className="num">SKUs</th><th className="num">Units</th><th></th></tr></thead>
            <tbody>{locs.map((l) => (
              <tr key={l.id}><td><Link href={`/stock?location=${l.id}`}>{l.code}</Link></td><td>{l.description}</td>
                <td className="num">{l.skus}</td><td className="num">{l.units}</td>
                <td className="num">{editable && l.units === 0 && (
                  <form action={deleteLocation} className="inline"><input type="hidden" name="warehouse_id" value={w.id} /><input type="hidden" name="id" value={l.id} /><button className="btn danger sm">Remove</button></form>)}</td></tr>))}
            </tbody></table>)}
      </div>
    </>
  );
}
