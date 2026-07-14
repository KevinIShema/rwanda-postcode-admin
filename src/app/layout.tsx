import './globals.css';
import 'leaflet/dist/leaflet.css';
import type { ReactNode } from 'react';
import { AuthShell } from '@/components/layout/AuthShell';

export const metadata = {
  title: 'Rwanda Postcode Admin',
  description: 'Admin dashboard for Rwanda Postcode System',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthShell>{children}</AuthShell>
      </body>
    </html>
  );
}
