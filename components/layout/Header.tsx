/**
 * Header component - App header with navigation
 */

'use client';

import { signOut, useSession } from 'next-auth/react';
import { LogOut, Map } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import styles from './Header.module.scss';

export function Header() {
  const { data: session } = useSession();

  const handleLogout = async () => {
    await signOut({ callbackUrl: '/login' });
  };

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        <div className={styles.content}>
          <div className={styles.logoGroup}>
            <div className={styles.logoIcon}>
              <Map className="w-6 h-6" />
            </div>
            <div className={styles.logoContent}>
              <h1 className={styles.title}>
                GPS Log Viewer
              </h1>
              <p className={styles.subtitle}>
                Cloudflare R2 GPX Viewer
              </p>
            </div>
          </div>

          {session && (
            <div className={styles.userSection}>
              <span className={styles.userName}>
                {session.user?.name}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className={styles.logoutButton}
              >
                <LogOut className="w-4 h-4" />
                <span className="logoutText">Logout</span>
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
