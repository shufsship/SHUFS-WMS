import { NextRequest } from 'next/server';
import { getUser } from '@/lib/auth';
import { movementQuery } from '@/lib/movements';
import { csvResponse, toCsv } from '@/lib/csv';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!(await getUser())) return new Response('Unauthorized', { status: 401 });
  const sp = Object.fromEntries(req.nextUrl.searchParams);
  const rows = await movementQuery(sp, 50000);
  return csvResponse('movements.csv', toCsv(
    ['Date', 'Type', 'SKU', 'Name', 'Qty', 'From', 'To', 'Reference', 'User'],
    rows.map((m) => [new Date(m.created_at).toISOString(), m.type, m.sku, m.name, m.qty, m.from_code, m.to_code, m.reference, m.user_name])));
}
