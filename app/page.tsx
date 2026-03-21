/**
 * Home page - Main GPS Log Viewer dashboard
 */

import { Dashboard } from '@/components/Dashboard';

// Force dynamic rendering to avoid SSR issues with useSearchParams
export const dynamic = 'force-dynamic';

export default function Home() {
  return <Dashboard />;
}
