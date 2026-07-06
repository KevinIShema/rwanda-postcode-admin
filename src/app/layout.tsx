import './globals.css';
import 'leaflet/dist/leaflet.css';
import type { ReactNode } from 'react';
import { AdminNav } from '@/components/layout/AdminNav';

export const metadata = {
  title: 'Rwanda Postcode Admin',
  description: 'Admin dashboard for Rwanda Postcode System',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AdminNav />
        {children}
      </body>
    </html>
  );
}
