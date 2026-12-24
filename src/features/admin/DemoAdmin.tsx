import { useMemo } from 'react';
import { DemoApi } from '@/lib/demoApi';
import { useMeta } from '@/lib/hooks';
import { Link } from '@/lib/router';
import { AdminProvider } from './core';
import { AdminShell } from './AdminShell';

/** Open dashboard on fictional data. It is wired to the in-browser demo shop and cannot reach the production API. */
export default function DemoAdmin({ params }: { params: { tab?: string; id?: string } }) {
  useMeta('لوحة الإدارة، نسخة عرض | belDERJA', undefined, true); const api = useMemo(() => new DemoApi(), []);
  return <AdminProvider api={api} base="/demo/admin"><AdminShell tab={params.tab} id={params.id} tools={<Link href="/demo" className="link">اخرج من العرض</Link>} /></AdminProvider>;
}
