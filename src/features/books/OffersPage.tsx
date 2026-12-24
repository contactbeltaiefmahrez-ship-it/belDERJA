import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { PACK_IDEAS } from '@shared/seed/store';
import { quoteCart } from '@shared/pricing';
import { booksCount } from '@shared/order';
import { asset } from '@/lib/env';
import { useMeta, formatDate } from '@/lib/hooks';
import { PAGE_META } from '@/lib/seo';
import { useShop } from '@/lib/shop';
import { useSearchParam } from '@/lib/router';
import { Shell } from '@/components/chrome';
import { AddButton, Cover, Money, Nq } from '@/components/bits';
import { CampaignBox, FixedPacks, useBundles } from '@/features/home/Offers';

/** Pick any books; the pile grows and the best price is worked out live with the same rules as the cart. */
export default function OffersPage() {
  const { snap, books, now, book, headline } = useShop(); const bundles = useBundles(); const want = Number(useSearchParam('n')) || 0, add = useSearchParam('add'); const m = PAGE_META['/offers'](snap); useMeta(m.title, m.description);
  const [sel, set] = useState<string[]>([]); const [target, setTarget] = useState(0);
  useEffect(() => { if (add && book(add)) set((s) => s.length ? s : [add]); if (want) { setTarget(want); if (want >= books.length) set(books.map((b) => b.id)); } }, [add, want]);
  const q = useMemo(() => quoteCart(sel.map((bookId) => ({ bookId, qty: 1 })), { ...snap, now: now() }), [sel, snap, now]); const goods = q.subtotal - q.discount; const steps = bundles.map((x) => x.b.size); const next = bundles.find((x) => x.b.size > sel.length); const goal = target > sel.length ? target : next?.b.size ?? 0;
  const toggle = (id: string) => set((s) => s.includes(id) ? s.filter((x) => x !== id) : [...s, id]); const off = headline && headline.state.phase !== 'running';
  return <Shell><section className="build-head"><div className="wrap"><h1>{snap.content.bundles.title}</h1><p className="lead">{snap.content.bundles.text}</p></div><img src={asset('scenes/stack10.webp')} srcSet={`${asset('scenes/stack10-900.webp')} 900w, ${asset('scenes/stack10.webp')} 1600w`} sizes="(max-width: 899px) 100vw, 50vw" alt="العشرة كتب فوق بعضهم" width={1600} height={1100} fetchPriority="high" /></section>
    <div className="wrap build"><div><h2 className="h-m">اختار كتبك</h2><div className="ideas"><span className="small">ولّا ابدا من فكرة:</span>{PACK_IDEAS.map((p) => <button key={p.title} type="button" className="btn btn-line btn-s" onClick={() => { set(p.bookIds.filter((id) => book(id)?.visible)); setTarget(0); }}>{p.title}</button>)}{sel.length > 0 && <button type="button" className="link" onClick={() => { set([]); setTarget(0); }}>نحّي الكل</button>}</div>
      <ul className="picks">{books.map((b) => { const on = sel.includes(b.id); return <li key={b.id}><button type="button" aria-pressed={on} onClick={() => toggle(b.id)} className="pick" style={{ '--c': b.colour } as CSSProperties}><Cover book={b} sizes="(max-width: 899px) 44vw, 200px" alt="" /><span className="pick-t">{b.title}</span><span className="pick-m"><Nq />{on ? 'معاك' : 'زيدو'}</span></button></li>; })}</ul></div>
      <aside className="build-side" aria-label="باقتك"><div className="build-card"><div className="mini-pile" aria-hidden="true">{sel.length ? [...sel].reverse().map((id, i) => <img key={id} src={asset(`books/${id}/spine.webp`)} alt="" width={1260} height={60} style={{ translate: `${[0, 6, -5, 3, -7, 5, -2][i % 7]}px 0` }} />) : <p>الكتب اللي تختارهم يتحطّو هوني.</p>}</div>
        <ol className="ladder" aria-label="درجات السوم">{bundles.map(({ b }) => <li key={b.id} className={sel.length >= b.size ? 'is-on' : ''}><b className="num">{b.size}</b><Money v={b.price} /></li>)}</ol>
        <div aria-live="polite" className="build-sum">{sel.length ? <><p className="small">{booksCount(sel.length)}</p><p className="build-price">{q.discount > 0 && <s><Money v={q.subtotal} /></s>} <Money v={goods} /></p><p className={q.discount > 0 ? 'save' : 'small muted'}>{q.discount > 0 ? <>تربح <Money v={q.discount} />، الكتاب بـ <Money v={Math.round(goods / sel.length)} /></> : off && headline.state.next ? <>العرض موقّف توّا. يرجع {formatDate(headline.state.next, 'full')}.</> : 'زيد كتاب آخر باش السوم ينزل.'}</p>{goal > sel.length && !off && <p className="small">باقيلك {booksCount(goal - sel.length)} باش توصل لسوم {steps.includes(goal) ? booksCount(goal) : 'الباقة'}.</p>}</> : <p>ابدا بكتاب واحد.</p>}</div>
        {sel.length ? <AddButton ids={sel} className="btn-block" label="زيد الباقة للسلّة" open /> : <button type="button" className="btn btn-block" disabled><Nq />زيد الباقة للسلّة</button>}</div></aside></div>
    <div className="wrap build-camp"><FixedPacks /><CampaignBox /></div></Shell>;
}
