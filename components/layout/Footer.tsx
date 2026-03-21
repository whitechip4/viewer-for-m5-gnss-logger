/**
 * Footer component - App footer
 */

import styles from './Footer.module.scss';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <p className={styles.text}>
          Cloud GPS Log Viewer - Powered by Cloudflare R2 & OpenStreetMap
        </p>
      </div>
    </footer>
  );
}
