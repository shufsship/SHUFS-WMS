import Link from 'next/link';
import { q } from '@/lib/db';
import { can, requireUser } from '@/lib/auth';
import { Flash } from '@/components/Flash';
import { Empty, PageHeader, SP, fmtMoney } from '@/components/ui';
import { ProductFields } from '@/components/ProductFields';
import { createProduct } from './actions';

export default async function Products({ searchParams }: { searchParams: SP }) {
  const user = await requireUser();
  const sp = await searchParams;
  const search = sp.q?.trim() ?? '';
  const rows = await q(`
    SELECT p.*, coalesce(sum(s.qty),0)::int AS on_hand
    FROM products p LEFT JOIN stock s ON s.product_id=p.id
    WHERE $1 = '' OR p.sku ILIKE '%'||$1||'%' OR p.name ILIKE '%'||$1||'%' OR p.barcode = $1
    GROUP BY p.id ORDER BY p.sku`, [search]);
  return (
    <>
      <PageHeader title="Products" />
      <Flash sp={sp} />
      {can.editMasterData(user) && (
        <div className="card"><details><summary>+ Add product</summary>
          <form action={createProduct} className="cols" style={{ marginTop: 12 }}>
            <ProductFields />
            <button className="btn primary">Create product</button>
          </form></details></div>
      )}
      <div className="card">
        <form className="filters"><input name="q" defaultValue={search} placeholder="Search SKU, name or barcode" /><button className="btn secondary">Search</button></form>
        {rows.length === 0 ? <Empty>No products found.</Empty> : (
          <div className="table-wrap"><table>
            <thead><tr><th>SKU</th><th>Name</th><th>Unit</th><th className="num">Unit cost</th><th className="num">On hand</th><th className="num">Reorder at</th></tr></thead>
            <tbody>{rows.map((p) => (
              <tr key={p.id}>
                <td><Link href={`/products/${p.id}`}>{p.sku}</Link></td><td>{p.name}</td><td>{p.unit}</td>
                <td className="num">{fmtMoney(p.unit_cost)}</td>
                <td className={`num ${p.reorder_level > 0 && p.on_hand <= p.reorder_level ? 'low' : ''}`}>{p.on_hand}</td>
                <td className="num">{p.reorder_level}</td>
              </tr>))}</tbody>
          </table></div>)}
      </div>
    </>
  );
}
