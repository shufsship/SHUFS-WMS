import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { Flash } from '@/components/Flash';
import { Badge, PageHeader, SP, fmtDate } from '@/components/ui';
import { createUser, updateUser } from './actions';

export default async function Users({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['admin']);
  const sp = await searchParams;
  const users = await q('SELECT id, name, email, role, active, created_at FROM users ORDER BY active DESC, name');
  return (
    <>
      <PageHeader title="Users" />
      <Flash sp={sp} />
      <div className="card"><h2>Add user</h2>
        <form action={createUser} className="cols">
          <label>Name<input name="name" required /></label>
          <label>Email<input name="email" type="email" required /></label>
          <label>Temporary password<input name="password" type="password" minLength={8} required autoComplete="new-password" /></label>
          <label>Role<select name="role" defaultValue="staff"><option value="staff">Staff</option><option value="manager">Manager</option><option value="admin">Admin</option></select></label>
          <button className="btn primary">Create user</button>
        </form>
        <p className="muted small">Admin: everything incl. users · Manager: products, warehouses, stock adjustments, all operations · Staff: receiving, orders, transfers.</p>
      </div>
      <div className="card"><div className="table-wrap"><table>
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Created</th><th>Edit</th></tr></thead>
        <tbody>{users.map((u) => (
          <tr key={u.id}><td>{u.name}{u.id === me.id && <span className="muted"> (you)</span>}</td><td>{u.email}</td><td><Badge v={u.role} /></td>
            <td><Badge v={u.active ? 'active' : 'inactive'} /></td><td className="small">{fmtDate(u.created_at)}</td>
            <td><form action={updateUser} className="inline">
              <input type="hidden" name="id" value={u.id} />
              <select name="role" defaultValue={u.role}><option value="staff">Staff</option><option value="manager">Manager</option><option value="admin">Admin</option></select>
              <label className="row" style={{ display: 'inline-flex', gap: 4 }}><input type="checkbox" name="active" defaultChecked={u.active} style={{ width: 'auto' }} />Active</label>
              <input name="new_password" type="password" placeholder="New password (optional)" minLength={8} autoComplete="new-password" />
              <button className="btn secondary sm">Save</button>
            </form></td></tr>))}</tbody>
      </table></div></div>
    </>
  );
}
