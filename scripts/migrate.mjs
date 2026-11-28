// Applies db/schema.sql and creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD
// when the users table is empty. Runs before `next start`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const sql = fs.readFileSync(path.join(here, '..', 'db', 'schema.sql'), 'utf8');

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set');
  process.exit(1);
}
const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined,
});
await client.connect();
await client.query(sql);
console.log('[migrate] schema up to date');

const { rows } = await client.query('SELECT count(*)::int AS n FROM users');
if (rows[0].n === 0) {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    const hash = await bcrypt.hash(password, 10);
    await client.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,'admin')`,
      ['Administrator', email, hash],
    );
    console.log(`[migrate] created first admin ${email}`);
  } else {
    console.warn('[migrate] no users yet: set ADMIN_EMAIL and ADMIN_PASSWORD to create the first admin');
  }
}
await client.end();
