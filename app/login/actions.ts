'use server';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { q } from '@/lib/db';
import { SESSION_COOKIE, sessionCookieOptions, signSession } from '@/lib/session';

const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

export async function login(fd: FormData) {
  const email = String(fd.get('email') ?? '').trim().toLowerCase();
  const password = String(fd.get('password') ?? '');
  const rows = await q<{ id: number; password_hash: string }>(
    'SELECT id, password_hash FROM users WHERE email=$1 AND active',
    [email],
  );
  const u = rows[0];
  const ok = u ? await bcrypt.compare(password, u.password_hash) : await bcrypt.compare(password, DUMMY_HASH);
  if (!u || !ok) redirect('/login?error=' + encodeURIComponent('Wrong email or password'));
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await signSession(u.id), sessionCookieOptions);
  redirect('/');
}

export async function logout() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect('/login');
}
