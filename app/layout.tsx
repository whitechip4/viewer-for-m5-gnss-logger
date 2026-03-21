import type { Metadata } from 'next';
import { Providers } from '@/components/Providers';
import styles from './layout.module.scss';
import './globals.scss';

export const metadata: Metadata = {
  title: 'Cloud GPS Log Viewer',
  description: 'View and analyze GPS logs from Cloudflare R2 storage',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${styles.body} antialiased`}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
