import { useEffect, useState } from 'react';
import type { Order } from '@shared/types';
import { STATUS, booksCount, orderMessage, whatsappLink } from '@shared/order';
import { formatPhone } from '@shared/validation';
import { useMeta, formatDate } from '@/lib/hooks';
import { useShop } from '@/lib/shop';
import { Link } from '@/lib/router';
import { myOrders } from '@/lib/orders';
import { Shell } from '@/components/chrome';
import { Cover, Money, Nq } from '@/components/bits';

export function OrderDetails({ order: o }: { order: Order }) {
  const { book } = useShop(); const q = o.quote;
  return <div className="od"><section aria-label="الكتب"><h2 className="h-m">{booksCount(q.count)}</h2><ul className="cart-lines">{q.lines.map((l) => { const b = book(l.bookId); return <li key={l.bookId}>{b ? <Cover book={b} sizes="72px" alt="" /> : <span />}<div><p className="cl-t">{l.title}</p><p className="small muted">{l.qty} × <Money v={l.unit} /></p></div><Money v={l.total} className="cl-p" /></li>; })}</ul>
      <dl className="totals"><div><dt>بالسوم العادي</dt><dd><Money v={q.subtotal} /></dd></div>{q.offers.map((x) => <div key={x.id} className="t-off"><dt>{x.title}</dt><dd><Money v={-x.saving} /></dd></div>)}<div><dt>التوصيل</dt><dd>{q.delivery === null ? 'يتحدّد في التأكيد' : q.delivery === 0 ? 'بلاش' : <Money v={q.delivery} />}</dd></div><div className="t-sum"><dt>المجموع</dt><dd><Money v={q.total} /></dd></div></dl></section>
    <section aria-label="معلوماتك"><h2 className="h-m">وين توصل</h2><dl className="who"><div><dt>الاسم</dt><dd>{o.customer.name}</dd></div><div><dt>التليفون</dt><dd><bdi className="num ltr">{formatPhone(o.customer.phone)}</bdi></dd></div><div><dt>العنوان</dt><dd>{o.customer.address}، {o.customer.delegation}، {o.customer.governorate}</dd></div>{o.customer.notes && <div><dt>ملاحظة</dt><dd>{o.customer.notes}</dd></div>}</dl></section></div>;
}
export function Timeline({ order: o }: { order: Order }) { return <ol className="tline">{o.history.map((h, i) => <li key={i} className={i === o.history.length - 1 ? 'is-now' : ''}><Nq /><span><b>{STATUS[h.status].customer}</b><time dateTime={h.at}>{formatDate(h.at, 'full')}</time></span></li>)}</ol>; }

export default function OrderPage({ params }: { params: { ref?: string } }) {
  const { snap } = useShop(); const [o, set] = useState<Order | null | undefined>(undefined); useMeta('الكوموند | belDERJA', undefined, true); useEffect(() => { set(myOrders().find((x) => x.ref === params.ref) ?? null); }, [params.ref]);
  if (o === undefined) return <Shell><div className="wrap page-pad" /></Shell>;
  if (!o) return <Shell><div className="wrap page-pad stack"><h1 className="h-l">الكوموند هاذي موش محفوظة هوني</h1><p className="lead">باش تشوفها، اكتب المرجع ورقم التليفون.</p><p><Link href="/track" className="btn"><Nq />تتبّع الكوموند</Link></p></div></Shell>;
  const wa = whatsappLink(snap.settings.whatsapp, orderMessage(o));
  return <Shell><div className="wrap page-pad"><div className="done"><div className="stack"><h1 className="h-l">{o.demo ? 'تسجّلت الكوموند التجريبية' : 'وصلتنا الكوموند، يعيّشك'}</h1><p className="lead">المرجع متاعك <b className="ref"><bdi className="ltr">{o.ref}</bdi></b></p>
      {o.demo ? <p className="notice">نسخة عرض: الكوموند هاذي مسجّلة في المتصفّح متاعك برك، وما وصلت لحتّى حد. تنجّم تشوفها في <Link href="/demo/admin/orders">لوحة الإدارة التجريبية</Link>.</p> : null}
      <h2 className="h-m">شنوّة يصير توّا؟</h2><ol className="steps steps-s"><li><span className="step-n num" aria-hidden="true">1</span><p>{snap.settings.checkout.confirmText}</p></li><li><span className="step-n num" aria-hidden="true">2</span><p>{snap.settings.delivery.text}</p></li><li><span className="step-n num" aria-hidden="true">3</span><p>{snap.settings.payment.text}</p></li></ol>
      <div className="world-buy no-print"><a className="btn" href={wa} target="_blank" rel="noopener"><Nq />ابعث الكوموند على واتساب</a><Link href="/books" className="link">ارجع للكتب</Link></div></div></div><OrderDetails order={o} /></div></Shell>;
}
