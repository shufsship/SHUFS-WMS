import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { q } from './db';
import { SESSION_COOKIE, verifySession } from './session';

export type Role = 'admin' | 'manager' | 'staff';
export type User = { id: number; name: string; email: string; role: Role };

export const getUser = cache(async (): Promise<User | null> => {
  const jar = await cookies();
  const s = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!s) return null;
  const rows = await q<User>(
    'SELECT id, name, email, role FROM users WHERE id = $1 AND active',
    [s.uid],
  );
  return rows[0] ?? null;
});

/** Use in pages: redirects to /login, or to / when the role is not allowed. */
export async function requireUser(roles?: Role[]): Promise<User> {
  const u = await getUser();
  if (!u) redirect('/login');
  if (roles && !roles.includes(u.role)) redirect('/?error=' + encodeURIComponent('You do not have access to that page'));
  return u;
}

export const MANAGERS: Role[] = ['admin', 'manager'];
export const can = {
  editMasterData: (u: User) => u.role !== 'staff',
  adjustStock: (u: User) => u.role !== 'staff',
  manageUsers: (u: User) => u.role === 'admin',
};
