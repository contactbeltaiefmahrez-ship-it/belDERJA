import { booksCount } from '@shared/order';
import { useShop } from '@/lib/shop';
import { useDialog } from '@/lib/hooks';
import { useGo, Link } from '@/lib/router';
import { Countdown, Cover, Money, Nq, Qty } from './bits';

/** "Add one more book…" The offer is shown with its real arithmetic, never as pressure. */
export function StepHint({ onPick }: { onPick?: () => void }) {
  const { step, quote } = useShop(); if (!step) return null; const words = booksCount(step.add);
  return <p className="hint-step"><Nq /><span>{step.cheaper ? <>زيد {words} والمجموع يولّي <Money v={step.total} />، أقلّ من اللي تخلّصو توّا.</> : <>زيد {words} ويولّي الكتاب بـ <Money v={step.perBook} /> عوض <Money v={Math.round((quote.subtotal - quote.discount) / quote.count)} />.</>} <Link href="/offers" onClick={onPick}>اختار</Link></span></p>;
}

export function Totals({ checkout = false }: { checkout?: boolean }) {
  const { quote: q, snap } = useShop();
  return <div className="totals"><dl><div><dt>{booksCount(q.count)} بالسوم العادي</dt><dd><Money v={q.subtotal} /></dd></div>
    {q.offers.map((o) => <div key={o.kind + o.id} className="t-off"><dt>{o.title}{o.times > 1 && ` × ${o.times}`}</dt><dd><Money v={-o.saving} /></dd></div>)}
    {checkout && <div><dt>التوصيل</dt><dd>{q.delivery === null ? 'يتحدّد في التأكيد' : q.delivery === 0 ? 'بلاش' : <Money v={q.delivery} />}</dd></div>}
    <div className="t-sum"><dt>المجموع{q.delivery === null && <span className="hint"> بلا التوصيل</span>}</dt><dd><Money v={checkout ? q.total : q.subtotal - q.discount} /></dd></div>
    </dl>{q.discount > 0 && <p className="t-save">ربحت <Money v={q.discount} /></p>}{checkout && !snap.settings.delivery.configured && <p className="hint">{snap.settings.delivery.text}</p>}</div>;
}

export function CartDrawer() {
  const { cartOpen, openCart, lines, quote, setQty, book, snap, headline } = useShop(); const close = () => openCart(false); const ref = useDialog(cartOpen, close); const go = useGo();
  if (!cartOpen) return null; const run = headline?.state.phase === 'running' && quote.offers.some((o) => o.kind === 'bundle') ? headline : null;
  return <div className="cart-drawer"><button type="button" className="scrim" aria-label="سكّر السلّة" onClick={close} tabIndex={-1} /><div className="cart-panel" role="dialog" aria-modal="true" aria-labelledby="cart-t" ref={ref}>
    <div className="cart-head"><h2 id="cart-t">السلّة</h2><button type="button" className="link" onClick={close} data-autofocus>سكّر</button></div>
    {!lines.length ? <div className="cart-empty stack"><p className="lead">السلّة فارغة.</p><p>ابدا من حاجة تحبّ تعملها، والكتاب يجي بعدها.</p><Link href="/books" className="btn" onClick={close}><Nq />شوف الكتب</Link></div> : <>
      <ul className="cart-lines">{quote.lines.map((l) => { const b = book(l.bookId); return b && <li key={l.bookId}><Link href={`/books/${b.id}`} onClick={close} tabIndex={-1} aria-hidden="true"><Cover book={b} sizes="72px" alt="" /></Link><div><Link href={`/books/${b.id}`} onClick={close} className="cl-t">{l.title}</Link><p className="small muted"><Money v={l.unit} /></p><Qty value={l.qty} label={l.title} max={snap.settings.checkout.maxQty} onChange={(n) => setQty(l.bookId, n)} /></div><Money v={l.total} className="cl-p" /></li>; })}</ul>
      <div className="cart-foot"><StepHint onPick={close} /><Totals />{run && <p className="small"><Countdown compact to={run.state.end} prefix="سوم الباقة يوفى بعد" /></p>}<button type="button" className="btn btn-block" onClick={() => { close(); go('/checkout'); }}><Nq />كمّل الكوموند</button><button type="button" className="link" onClick={close}>كمّل اختار</button></div></>}
  </div></div>;
}
