import { useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'wouter';
import { formatPhone } from '@shared/validation';
import { booksCount, whatsappLink } from '@shared/order';
import { asset, IS_DEMO_BUILD } from '@/lib/env';
import { Link, useSection } from '@/lib/router';
import { useDialog } from '@/lib/hooks';
import { useShop } from '@/lib/shop';
import { track } from '@/lib/analytics';
import { Countdown, Nq } from './bits';
import { CartDrawer } from './cart';

const NAV: [string, string][] = [['books', 'الكتب'], ['collections', 'السلاسل'], ['order', 'كيفاش تكوموندي'], ['contact', 'تواصل معانا']];

function Announce() {
  const { headline, snap } = useShop(); const run = headline?.state.phase === 'running' ? headline : null; const a = snap.content.announcement;
  useEffect(() => { if (run) track('campaign_view', { id: run.campaign.id, round: run.state.round }); }, [run?.campaign.id, run?.state.round]);
  if (!run && !a.enabled) return null;
  return <div className="announce on-dark"><div className="wrap">{run ? <Link href="/offers"><b>{run.campaign.name}</b><span className="an-msg">{run.campaign.message}</span><Countdown compact to={run.state.end} prefix="يوفى بعد" /></Link> : <span>{a.text}</span>}{IS_DEMO_BUILD && <Link href="/demo" className="tag demo-tag">نسخة عرض</Link>}</div></div>;
}

function Header() {
  const { quote, openCart, cartOpen } = useShop(); const [path] = useLocation(); const go = useSection(); const [top, setTop] = useState(true); const [moved, setMoved] = useState(false); const [menu, setMenu] = useState(false); const home = path === '/';
  useEffect(() => { const f = () => { setTop(scrollY < innerHeight * .72); setMoved(scrollY > 12); }; f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, [path]);
  useEffect(() => setMenu(false), [path]);
  const ref = useDialog(menu, () => setMenu(false)); const over = home && top;
  const links = (cls: string) => <ul className={cls}>{NAV.slice(0, 2).map(([id, l]) => <li key={id}><button type="button" onClick={() => { setMenu(false); go(id); }}>{l}</button></li>)}<li><Link href="/offers" aria-current={path === '/offers' ? 'page' : undefined}>العروض</Link></li>{NAV.slice(2).map(([id, l]) => <li key={id}><button type="button" onClick={() => { setMenu(false); go(id); }}>{l}</button></li>)}</ul>;
  return <header className={`site-header ${over ? `is-over on-dark ${moved ? 'is-moved' : ''}` : ''}`}><div className="wrap">
    <Link href="/" className="logo" aria-label="belDERJA، الصفحة الرئيسية"><img src={asset(over ? 'brand/signature-on-signal.svg' : 'brand/signature.svg')} alt="belDERJA بالدارجة" width={150} height={35} /></Link>
    <nav aria-label="التنقّل الرئيسي" className="nav-desk">{links('nav-list')}</nav>
    <div className="head-end"><button type="button" className="cart-btn" data-cart-button onClick={() => openCart(true)} aria-haspopup="dialog" aria-expanded={cartOpen}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 8.5h14l1 11.5H4zM8.5 11V7a3.5 3.5 0 0 1 7 0v4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square" /></svg><span>السلّة</span><b className="num" aria-hidden="true">{quote.count}</b><span className="sr">{quote.count ? `فيها ${booksCount(quote.count)}` : 'فارغة'}</span></button>
      <button type="button" className="menu-btn" onClick={() => setMenu(true)} aria-haspopup="dialog" aria-expanded={menu}><Nq />المينو</button></div></div>
    {menu && <div className="menu on-dark" role="dialog" aria-modal="true" aria-label="المينو" ref={ref}><button type="button" className="menu-close" onClick={() => setMenu(false)}>سكّر</button>{links('menu-list')}</div>}
  </header>;
}

/** Floating chat object: an original 3D bubble carrying the three nuqtas, always labelled so nobody has to guess. */
export function WhatsApp() {
  const { snap } = useShop(); const s = snap.settings; const [path] = useLocation(); if (path.includes('/admin')) return null;
  return <a className="wa" href={whatsappLink(s.whatsapp, s.whatsappMessage)} target="_blank" rel="noopener" aria-label={`ابعثلنا على واتساب، ${formatPhone(s.whatsapp)}`}><span className="wa-obj" aria-hidden="true"><i style={{ backgroundImage: `url(${asset('scenes/whatsapp-object.webp')})` }} /></span><span className="wa-label" aria-hidden="true"><b>واتساب</b><span>عندك سؤال؟</span></span></a>;
}

function Footer() {
  const { snap, books } = useShop(); const s = snap.settings; const go = useSection();
  return <footer className="footer on-dark"><div className="wrap foot-grid">
    <div className="stack"><img src={asset('brand/logo-on-ink.svg')} alt="belDERJA بالدارجة: المعرفة بالدارجة" width={300} height={94} loading="lazy" /><p className="foot-line">المعرفة، بالدارجة.</p></div>
    <nav aria-label="الكتب"><h2>الكتب</h2><ul>{books.map((b) => <li key={b.id}><Link href={`/books/${b.id}`}>{b.title}</Link></li>)}</ul></nav>
    <nav aria-label="معلومات"><h2>الشراء</h2><ul><li><Link href="/offers">العروض والباقات</Link></li><li><button type="button" onClick={() => go('order')}>كيفاش تكوموندي</button></li><li><Link href="/track">تتبّع كوموند</Link></li><li><Link href="/privacy">معطياتك الشخصية</Link></li>{snap.content.terms && <li><Link href="/terms">شروط البيع</Link></li>}</ul></nav>
    <div className="stack"><h2>تواصل معانا</h2><a className="foot-wa" href={whatsappLink(s.whatsapp, s.whatsappMessage)} target="_blank" rel="noopener">واتساب <bdi className="num ltr">+216 {formatPhone(s.whatsapp)}</bdi></a>
      {s.email ? <a href={`mailto:${s.email}`} className="ltr">{s.email}</a> : IS_DEMO_BUILD && <p className="small foot-dim">الإيميل: يستنّى التأكيد، موش ظاهر للحرفاء.</p>}
      {IS_DEMO_BUILD && <Link href="/demo" className="small foot-dim">نسخة العرض: حساب الحريف ولوحة الإدارة</Link>}</div>
  </div><div className="wrap foot-end"><p>© <span className="num">2026</span> belDERJA. كتب مطبوعة، مكتوبة لتونس وبالتونسي.</p></div></footer>;
}

export function Shell({ children }: { children: ReactNode }) {
  const { offline, snap, headline } = useShop(); const [path] = useLocation(); const ann = headline?.state.phase === 'running' || snap.content.announcement.enabled;
  useEffect(() => { track('page_view', { path }); }, [path]);
  return <div className={ann ? 'has-ann' : ''}><a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>امشي للمحتوى</a>
    <Announce /><Header />
    {offline && <p className="notice warn offline" role="status">ما نجّمناش نوصلو للسيرفر. تنجّم تتصفّح، أمّا قبل ما تكوموندي ثبّت في الكونكسيون. <a href={whatsappLink(snap.settings.whatsapp, snap.settings.whatsappMessage)} target="_blank" rel="noopener">ولّا ابعثلنا على واتساب</a>.</p>}
    <main id="main" tabIndex={-1}>{children}</main><Footer /><WhatsApp /><CartDrawer /></div>;
}
