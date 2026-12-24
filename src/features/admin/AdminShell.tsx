import { useState, type ReactNode } from 'react';
import { asset } from '@/lib/env';
import { Link } from '@/lib/router';
import '@/styles/admin.css';
import { useAdmin, Confirm } from './core';
import { Overview } from './Overview';
import { Books } from './Books';
import { Orders } from './Orders';
import { Campaigns } from './Campaigns';
import { Bundles } from './Bundles';
import { Reviews } from './Reviews';
import { Content } from './Content';
import { SettingsPage } from './SettingsPage';

const TABS: [string, string][] = [['', 'الملخّص'], ['orders', 'الكوموندات'], ['books', 'الكتب'], ['campaigns', 'الحملات'], ['bundles', 'الباقات'], ['reviews', 'الآراء'], ['content', 'النصوص'], ['settings', 'الإعدادات']];
/** Same screens for the demo and for production; only the API behind them changes. */
export function AdminShell({ tab = '', id, tools }: { tab?: string; id?: string; tools: ReactNode }) {
  const { base, api, orders, act } = useAdmin(); const [nav, setNav] = useState(false); const pending = orders.filter((o) => o.status === 'new').length;
  return <div className="admin"><header className="ad-bar on-dark"><Link href="/" className="logo"><img src={asset('brand/signature-on-ink.svg')} alt="belDERJA، ارجع للموقع" width={140} height={33} /></Link><button type="button" className="ad-menu" aria-expanded={nav} onClick={() => setNav(!nav)}>{TABS.find(([t]) => t === tab)?.[1] ?? 'المينو'}</button>
      <nav aria-label="أقسام الإدارة" className={nav ? 'is-open' : ''}>{TABS.map(([t, l]) => <Link key={t} href={`${base}${t ? '/' + t : ''}`} aria-current={tab === t ? 'page' : undefined} onClick={() => setNav(false)}>{l}{t === 'orders' && pending > 0 && <b className="num">{pending}</b>}</Link>)}</nav>
      <div className="ad-tools">{api.demo && <><p className="tag demo-tag">نسخة عرض</p><p>بيانات خيالية. كل تبديل يقعد في المتصفّح متاعك برك، وما يمسّ شي في الموقع الحقيقي.</p>{api.reset && <Confirm kind="btn-line" label="رجّع بيانات العرض" sure="أكّد الترجيع" onYes={() => void act('رجعت بيانات العرض كيما كانت', () => api.reset!())} />}</>}{tools}</div></header>
    <main className="ad-main" id="main">{tab === 'orders' ? <Orders id={id} /> : tab === 'books' ? <Books id={id} /> : tab === 'campaigns' ? <Campaigns id={id} /> : tab === 'bundles' ? <Bundles id={id} /> : tab === 'reviews' ? <Reviews /> : tab === 'content' ? <Content /> : tab === 'settings' ? <SettingsPage /> : <Overview />}</main></div>;
}
