import { useEffect, useMemo, useState } from 'react';
import type { Order } from '@shared/types';
import { DEMO_CUSTOMER, demoOrders } from '@shared/seed/demo';
import { STATUS, booksCount } from '@shared/order';
import { formatPhone } from '@shared/validation';
import { DemoApi } from '@/lib/demoApi';
import { useMeta, formatDate } from '@/lib/hooks';
import { useShop } from '@/lib/shop';
import { Link, useGo } from '@/lib/router';
import { Shell } from '@/components/chrome';
import { AddButton, Cover3D, Loader, Money, Nq } from '@/components/bits';
import { OrderDetails, Timeline } from '@/features/checkout/OrderPage';

const TABS: [string, string][] = [['', 'الملخّص'], ['orders', 'الكوموندات'], ['books', 'كتبي'], ['addresses', 'العناوين'], ['profile', 'معلوماتي']];
/** The customer side, filled with a fictional reader. No login, no real person. */
export default function AccountPage({ params }: { params: { tab?: string } }) {
  useMeta('حساب الحريف، نسخة عرض | belDERJA', undefined, true); const tab = params.tab ?? ''; const { snap, book, now } = useShop(); const go = useGo(); const [mine, setMine] = useState<Order[] | null>(null); const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { const api = new DemoApi(); void api.load().then((d) => { const fake = demoOrders(now(), 34).slice(3).filter((_, i) => i % 6 === 0).slice(0, 5).map((o) => ({ ...o, customer: { ...o.customer, name: DEMO_CUSTOMER.name, phone: DEMO_CUSTOMER.phone, ...DEMO_CUSTOMER.addresses[0] } })); const refs = new Set(api.placed()), placed = d.orders.filter((o) => refs.has(o.ref)); setMine([...placed, ...fake].sort((a, b) => b.createdAt.localeCompare(a.createdAt))); }); }, []);
  const shelf = useMemo(() => { const m = new Map<string, number>(); (mine ?? []).filter((o) => o.status !== 'cancelled' && o.status !== 'returned').forEach((o) => o.quote.lines.forEach((l) => m.set(l.bookId, (m.get(l.bookId) ?? 0) + l.qty))); return [...m]; }, [mine]); const active = (mine ?? []).filter((o) => ['new', 'confirmed', 'preparing', 'shipped'].includes(o.status)); const spent = (mine ?? []).filter((o) => !['cancelled', 'returned'].includes(o.status)).reduce((s, o) => s + o.quote.total, 0);
  const rows = (list: Order[]) => <ul className="ac-orders">{list.map((o) => <li key={o.ref}><button type="button" aria-expanded={open === o.ref} onClick={() => setOpen(open === o.ref ? null : o.ref)}><span><b><bdi className="ltr">{o.ref}</bdi></b><time>{formatDate(o.createdAt)}</time></span><span>{booksCount(o.quote.count)}</span><Money v={o.quote.total} /><span className={`st st-${o.status}`}><Nq />{STATUS[o.status].customer}</span></button>{open === o.ref && <div className="ac-open"><Timeline order={o} /><OrderDetails order={o} /></div>}</li>)}</ul>;
  return <Shell><div className="wrap page-pad ac"><div className="ac-head"><div><p className="tag demo-tag"><Nq />عرض: حريفة خيالية</p><h1 className="h-l">عسلامة سلمى</h1></div><button type="button" className="link" onClick={() => go('/demo')}>اخرج من العرض</button></div>
    <nav className="ac-tabs" aria-label="أقسام الحساب">{TABS.map(([id, l]) => <Link key={id} href={`/demo/account${id ? '/' + id : ''}`} aria-current={tab === id ? 'page' : undefined}>{l}</Link>)}</nav>
    {!mine ? <p className="page-load"><Loader /></p> : tab === 'orders' ? <section><h2 className="h-m">كل الكوموندات</h2>{rows(mine)}</section>
      : tab === 'books' ? <section><h2 className="h-m">الكتب اللي شريتهم</h2><ul className="ac-shelf">{shelf.map(([id, n]) => { const b = book(id); return b && <li key={id}><Link href={`/books/${id}`}><Cover3D book={b} sizes="160px" /><b>{b.title}</b></Link><p className="small muted">{n > 1 ? `${n} نسخ` : 'نسخة وحدة'}</p></li>; })}</ul><h2 className="h-m">يكمّلو المكتبة</h2><ul className="ac-shelf">{snap.books.filter((b) => b.visible && !shelf.some(([id]) => id === b.id)).slice(0, 4).map((b) => <li key={b.id}><Link href={`/books/${b.id}`}><Cover3D book={b} sizes="160px" /><b>{b.title}</b></Link><AddButton ids={[b.id]} label="زيد" done="تزاد" kind="btn-s btn-line" /></li>)}</ul></section>
      : tab === 'addresses' ? <section><h2 className="h-m">العناوين</h2><ul className="ac-addr">{DEMO_CUSTOMER.addresses.map((a) => <li key={a.label}><h3>{a.label}</h3><p>{a.address}</p><p>{a.delegation}، {a.governorate}</p></li>)}</ul></section>
      : tab === 'profile' ? <section><h2 className="h-m">معلوماتي</h2><dl className="who"><div><dt>الاسم</dt><dd>{DEMO_CUSTOMER.name}</dd></div><div><dt>التليفون</dt><dd><bdi className="num ltr">{formatPhone(DEMO_CUSTOMER.phone)}</bdi></dd></div><div><dt>أوّل كوموند</dt><dd>{formatDate(mine[mine.length - 1]?.createdAt ?? DEMO_CUSTOMER.since)}</dd></div></dl><p className="notice">الشراء في الموقع ما يطلبش حساب. الفضاء هذا يورّي كيفاش ينجّم يكون إذا الدار قرّرت تزيد الحسابات.</p></section>
      : <section className="ac-home"><dl className="ac-facts"><div><dt>كوموندات</dt><dd className="num">{mine.length}</dd></div><div><dt>في الطريق</dt><dd className="num">{active.length}</dd></div><div><dt>كتب في المكتبة</dt><dd className="num">{shelf.reduce((s, [, n]) => s + n, 0)}</dd></div><div><dt>المجموع</dt><dd><Money v={spent} /></dd></div></dl><h2 className="h-m">{active.length ? 'كوموندات قاعدة تتخدم' : 'آخر كوموند'}</h2>{rows(active.length ? active.slice(0, 3) : mine.slice(0, 1))}<h2 className="h-m">مكتبتك</h2><ul className="ac-shelf">{shelf.slice(0, 5).map(([id]) => { const b = book(id); return b && <li key={id}><Link href={`/books/${id}`}><Cover3D book={b} sizes="160px" /><b>{b.title}</b></Link></li>; })}</ul></section>}</div></Shell>;
}
