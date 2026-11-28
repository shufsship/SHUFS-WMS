import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { logout } from '../login/actions';

export const dynamic = 'force-dynamic';

const NAV = [
  { href: '/', label: 'Dashboard', icon: '🏠' },
  { href: '/products', label: 'Products', icon: '🏷️' },
  { href: '/warehouses', label: 'Warehouses', icon: '🏭' },
  { href: '/stock', label: 'Stock', icon: '📦' },
  { href: '/receiving', label: 'Receiving', icon: '📥' },
  { href: '/orders', label: 'Orders', icon: '📤' },
  { href: '/movements', label: 'Movements', icon: '🔁' },
  { href: '/reports', label: 'Reports', icon: '📊' },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">📦 SHUFS WMS</div>
        <nav>
          {NAV.map((n) => (
            <Link key={n.href} href={n.href}><span>{n.icon}</span>{n.label}</Link>
          ))}
          {user.role === 'admin' && <Link href="/users"><span>👥</span>Users</Link>}
        </nav>
        <div className="me">
          <div><strong>{user.name}</strong></div>
          <div className="muted small">{user.email} · {user.role}</div>
          <div className="row">
            <Link href="/account" className="small">My account</Link>
            <form action={logout}><button className="linkbtn small">Sign out</button></form>
          </div>
        </div>
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}
