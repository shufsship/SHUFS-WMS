import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'SHUFS WMS · Warehouse Management', description: 'Warehouse management system' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
