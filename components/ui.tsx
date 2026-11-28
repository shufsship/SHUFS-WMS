import Link from 'next/link';

export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="page-header">
      <h1>{title}</h1>
      <div className="actions">{children}</div>
    </div>
  );
}

export function Badge({ v }: { v: string }) {
  return <span className={`badge b-${v}`}>{v}</span>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="muted empty">{children}</p>;
}

export function BtnLink({ href, children, kind = 'primary' }: { href: string; children: React.ReactNode; kind?: string }) {
  return <Link className={`btn ${kind}`} href={href}>{children}</Link>;
}

export const fmtDate = (d: string | Date | null) =>
  d ? new Date(d).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

export const fmtMoney = (n: number | string) =>
  Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export type SP = Promise<Record<string, string | undefined>>;
