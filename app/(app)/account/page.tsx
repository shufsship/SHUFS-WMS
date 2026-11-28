import { requireUser } from '@/lib/auth';
import { Flash } from '@/components/Flash';
import { Badge, PageHeader, SP } from '@/components/ui';
import { changeOwnPassword, updateOwnName } from '../users/actions';

export default async function Account({ searchParams }: { searchParams: SP }) {
  const me = await requireUser();
  const sp = await searchParams;
  return (
    <>
      <PageHeader title="My account" />
      <Flash sp={sp} />
      <div className="grid two">
        <div className="card"><h2>Profile</h2>
          <p>{me.email} · <Badge v={me.role} /></p>
          <form action={updateOwnName} className="stack">
            <label>Name<input name="name" required defaultValue={me.name} /></label>
            <button className="btn primary">Save</button>
          </form></div>
        <div className="card"><h2>Change password</h2>
          <form action={changeOwnPassword} className="stack">
            <label>Current password<input name="current" type="password" required autoComplete="current-password" /></label>
            <label>New password<input name="new_password" type="password" minLength={8} required autoComplete="new-password" /></label>
            <label>Confirm new password<input name="confirm" type="password" minLength={8} required autoComplete="new-password" /></label>
            <button className="btn primary">Change password</button>
          </form></div>
      </div>
    </>
  );
}
