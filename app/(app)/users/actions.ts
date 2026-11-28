'use server';
import bcrypt from 'bcryptjs';
import { q } from '@/lib/db';
import { act, str, UserError } from '@/lib/actions-util';

const ROLES = ['admin', 'manager', 'staff'];
function role(fd: FormData) {
  const r = str(fd, 'role');
  if (!ROLES.includes(r)) throw new UserError('Invalid role');
  return r;
}
function password(fd: FormData, k = 'password') {
  const p = String(fd.get(k) ?? '');
  if (p.length < 8) throw new UserError('Password must be at least 8 characters');
  return p;
}

export async function createUser(fd: FormData) {
  return act(['admin'], '/users', async () => {
    await q('INSERT INTO users (name,email,password_hash,role) VALUES ($1,$2,$3,$4)',
      [str(fd, 'name'), str(fd, 'email').toLowerCase(), await bcrypt.hash(password(fd), 10), role(fd)]);
  }, 'User created');
}

export async function updateUser(fd: FormData) {
  return act(['admin'], '/users', async (me) => {
    const id = Number(fd.get('id'));
    const r = role(fd);
    const active = fd.get('active') === 'on';
    if (id === me.id && (r !== 'admin' || !active)) throw new UserError('You cannot remove your own admin access');
    await q('UPDATE users SET role=$1, active=$2 WHERE id=$3', [r, active, id]);
    const np = String(fd.get('new_password') ?? '');
    if (np) await q('UPDATE users SET password_hash=$1 WHERE id=$2', [await bcrypt.hash(password(fd, 'new_password'), 10), id]);
  }, 'User updated');
}

export async function changeOwnPassword(fd: FormData) {
  return act(null, '/account', async (me) => {
    const [u] = await q('SELECT password_hash FROM users WHERE id=$1', [me.id]);
    if (!(await bcrypt.compare(String(fd.get('current') ?? ''), u.password_hash))) throw new UserError('Current password is wrong');
    const np = password(fd, 'new_password');
    if (np !== fd.get('confirm')) throw new UserError('New passwords do not match');
    await q('UPDATE users SET password_hash=$1 WHERE id=$2', [await bcrypt.hash(np, 10), me.id]);
  }, 'Password changed');
}

export async function updateOwnName(fd: FormData) {
  return act(null, '/account', async (me) => {
    await q('UPDATE users SET name=$1 WHERE id=$2', [str(fd, 'name'), me.id]);
  }, 'Name updated');
}
