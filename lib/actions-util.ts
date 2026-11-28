import 'server-only';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getUser, Role, User } from './auth';

/** An error whose message is safe to show the user. */
export class UserError extends Error {}

export function str(fd: FormData, k: string, required = true): string {
  const v = String(fd.get(k) ?? '').trim();
  if (required && !v) throw new UserError(`${k.replace(/_/g, ' ')} is required`);
  return v;
}
export function int(fd: FormData, k: string, opts: { min?: number; required?: boolean } = {}): number {
  const raw = String(fd.get(k) ?? '').trim();
  if (!raw) {
    if (opts.required === false) return 0;
    throw new UserError(`${k.replace(/_/g, ' ')} is required`);
  }
  const n = Number(raw);
  if (!Number.isInteger(n)) throw new UserError(`${k.replace(/_/g, ' ')} must be a whole number`);
  if (opts.min !== undefined && n < opts.min) throw new UserError(`${k.replace(/_/g, ' ')} must be at least ${opts.min}`);
  return n;
}
export function num(fd: FormData, k: string): number {
  const raw = String(fd.get(k) ?? '').trim() || '0';
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) throw new UserError(`${k.replace(/_/g, ' ')} must be a positive number`);
  return n;
}

function friendly(e: unknown): string {
  if (e instanceof UserError) return e.message;
  const pg = e as { code?: string; detail?: string };
  if (pg?.code === '23505') return 'That code or reference already exists';
  if (pg?.code === '23503') return 'That record is in use and cannot be removed';
  if (pg?.code === '23514') return 'Not enough stock for that operation';
  console.error(e);
  return 'Something went wrong. Please try again.';
}

/**
 * Wraps a server action: checks the role, runs `fn`, then redirects back to
 * `back` (or the path `fn` returns) with a success or error message.
 */
export async function act(
  roles: Role[] | null,
  back: string,
  fn: (u: User) => Promise<string | void>,
  okMsg = 'Saved',
): Promise<never> {
  const u = await getUser();
  if (!u) redirect('/login');
  if (roles && !roles.includes(u.role)) redirect(`${back}?error=${encodeURIComponent('You do not have permission to do that')}`);
  let dest = back;
  let error: string | null = null;
  try {
    const r = await fn(u);
    if (typeof r === 'string') dest = r;
  } catch (e) {
    error = friendly(e);
  }
  revalidatePath('/', 'layout');
  const sep = (error ? back : dest).includes('?') ? '&' : '?';
  if (error) redirect(`${back}${sep}error=${encodeURIComponent(error)}`);
  redirect(`${dest}${sep}ok=${encodeURIComponent(okMsg)}`);
}
