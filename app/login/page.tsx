import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { login } from './actions';
import { Flash } from '@/components/Flash';
import type { SP } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default async function LoginPage({ searchParams }: { searchParams: SP }) {
  if (await getUser()) redirect('/');
  const sp = await searchParams;
  return (
    <div className="login-wrap">
      <form action={login} className="card login">
        <div className="brand big">📦 SHUFS WMS</div>
        <p className="muted">Sign in to the warehouse management system</p>
        <Flash sp={sp} />
        <label>Email<input name="email" type="email" required autoFocus autoComplete="username" /></label>
        <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
        <button className="btn primary full">Sign in</button>
      </form>
    </div>
  );
}
