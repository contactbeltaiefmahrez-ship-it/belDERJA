import type { CSSProperties } from 'react';
import { DEMO_REVIEW_LABEL, DEMO_REVIEW_LABEL_TN } from '@/lib/demoLabels';
import { whatsappLink } from '@shared/order';
import { useShop } from '@/lib/shop';
import { formatDate } from '@/lib/hooks';
import { asset } from '@/lib/env';
import { Link } from '@/lib/router';
import { Nq } from '@/components/bits';

export function Reviews({ bookId, title = 'آراء القرّاء' }: { bookId?: string; title?: string }) {
  const { snap, book } = useShop(); const list = snap.testimonials.filter((t) => t.status === 'approved' && (!bookId || t.bookId === bookId)); const s = snap.settings;
  return <div className="reviews"><h2>{title}</h2>{list.length ? <ul className="rev-list">{list.map((t) => <li key={t.id}>{t.demo && <p className="tag demo-tag"><bdi>{DEMO_REVIEW_LABEL}</bdi></p>}<blockquote><p>{t.text}</p><footer><b>{t.name}</b>{t.bookId && !bookId && <> على <Link href={`/books/${t.bookId}`}>{book(t.bookId)?.title}</Link></>}<time dateTime={t.date}>{formatDate(t.date)}</time></footer></blockquote>{t.demo && <p className="hint">{DEMO_REVIEW_LABEL_TN}</p>}</li>)}</ul>
    : <div className="rev-empty stack"><p className="lead">{snap.content.readers.empty}</p><a className="btn btn-line" href={whatsappLink(s.whatsapp, 'عسلامة، قريت كتاب من belDERJA ونحب نعطي رايي.')} target="_blank" rel="noopener"><Nq />ابعث رايك</a></div>}</div>;
}
/** Real sentences from the ten books, each with its page, on paper strips in the book's colour. */
export function Readers() {
  const { snap, books } = useShop();
  return <section className="readers" id="readers" aria-labelledby="read-t"><div className="wrap split-head"><h2 id="read-t">{snap.content.readers.title}</h2><p className="lead">{snap.content.readers.text}</p></div>
    <ul className="notes" tabIndex={0} aria-label="جمل من الكتب">{books.map((b) => <li key={b.id} className={`on-${b.on}`} style={{ '--c': b.ground } as CSSProperties}><Link href={`/books/${b.id}`}><span className="note-q">{b.excerpt.text}</span><span className="note-b">{b.title}، صفحة {b.excerpt.page}</span></Link></li>)}</ul>
    <div className="wrap readers-low"><img src={asset('scenes/sill.webp')} srcSet={`${asset('scenes/sill-900.webp')} 900w, ${asset('scenes/sill.webp')} 1800w`} sizes="(max-width: 899px) 100vw, 55vw" alt="كتاب المطبخ التونسي محلول حذا الشبّاك، وضوّ العشية داخل من مشربية" loading="lazy" width={1800} height={1200} /><Reviews /></div></section>;
}
