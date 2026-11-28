import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { movementQuery } from '@/lib/movements';
import { Badge, Empty, PageHeader, SP, fmtDate } from '@/components/ui';

const PAGE = 50;

export default async function Movements({ searchParams }: { searchParams: SP }) {
  await requireUser();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const rows = await movementQuery(sp, PAGE + 1, (page - 1) * PAGE);
  const more = rows.length > PAGE;
  const base = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && k !== 'page') as [string, string][]);
  const link = (p: number) => { const s = new URLSearchParams(base); s.set('page', String(p)); return `/movements?${s}`; };
  return (
    <>
      <PageHeader title="Stock movements"><a className="btn secondary" href={`/api/export/movements?${base}`}>⬇ Export CSV</a></PageHeader>
      <div className="card">
        <form className="filters">
          <select name="type" defaultValue={sp.type ?? ''}><option value="">All types</option>
            {['receive', 'ship', 'transfer', 'adjust'].map((t) => <option key={t}>{t}</option>)}</select>
          <input name="q" defaultValue={sp.q ?? ''} placeholder="SKU, name or reference" />
          <input type="date" name="from" defaultValue={sp.from ?? ''} title="From date" />
          <input type="date" name="to" defaultValue={sp.to ?? ''} title="To date" />
          <button className="btn secondary">Filter</button>
        </form>
        {rows.length === 0 ? <Empty>No movements match.</Empty> : (
          <div className="table-wrap"><table>
            <thead><tr><th>When</th><th>Type</th><th>SKU</th><th>Name</th><th className="num">Qty</th><th>From</th><th>To</th><th>Reference</th><th>By</th></tr></thead>
            <tbody>{rows.slice(0, PAGE).map((m) => (
              <tr key={m.id}><td className="small">{fmtDate(m.created_at)}</td><td><Badge v={m.type} /></td>
                <td><Link href={`/products/${m.product_id}`}>{m.sku}</Link></td><td>{m.name}</td><td className="num">{m.qty}</td>
                <td>{m.from_code ?? '—'}</td><td>{m.to_code ?? '—'}</td><td>{m.reference}</td><td>{m.user_name ?? '—'}</td></tr>))}</tbody>
          </table></div>)}
        <div className="row" style={{ marginTop: 12 }}>
          {page > 1 && <Link className="btn secondary sm" href={link(page - 1)}>← Newer</Link>}
          {more && <Link className="btn secondary sm" href={link(page + 1)}>Older →</Link>}
        </div>
      </div>
    </>
  );
}
