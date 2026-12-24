import { useMeta } from '@/lib/hooks';
import { PAGE_META } from '@/lib/seo';
import { asset } from '@/lib/env';
import { useShop } from '@/lib/shop';
import { Link } from '@/lib/router';
import { Shell } from '@/components/chrome';
import { AddButton, Cover3D, Money, Price } from '@/components/bits';
import { CampaignBox, useBundles } from '@/features/home/Offers';
import type { CSSProperties } from 'react';

/** The fast lane: every book, its price and one button, without waiting for any animation. */
export default function BooksPage() {
  const { books, snap } = useShop(); const packs = useBundles(), top = packs[packs.length - 1]; const m = PAGE_META['/books'](snap); useMeta(m.title, m.description);
  return <Shell><section className="cat-head"><img src={asset('scenes/shelf.webp')} srcSet={`${asset('scenes/shelf-900.webp')} 900w, ${asset('scenes/shelf.webp')} 1800w`} sizes="100vw" alt="رفوف مكتبة معبّية بكتب belDERJA" width={1800} height={1012} fetchPriority="high" /><div className="wrap"><h1>{snap.content.books.title}</h1><p className="lead">{snap.content.books.text}</p></div></section>
    <div className="wrap cat"><ul className="cat-list">{books.map((b) => { const c = snap.collections.find((x) => x.id === b.collectionId); return <li key={b.id} className={`cat-item on-${b.on} ${b.featured ? 'is-wide' : ''}`} style={{ '--g': b.ground } as CSSProperties}>
      <Link href={`/books/${b.id}`} className="cat-cover" tabIndex={-1} aria-hidden="true"><Cover3D book={b} sizes="(max-width: 899px) 50vw, 280px" eager={b.order < 4} /></Link>
      <div className="cat-text"><p className="small">{c?.name}</p><h2><Link href={`/books/${b.id}`}>{b.title}</Link></h2><p className="cat-pitch">{b.pitch}</p><ul className="cat-inc">{b.includes.map((x) => <li key={x}>{x}</li>)}</ul><div className="cat-buy"><Price book={b} /><AddButton ids={[b.id]} kind="btn-s" /></div></div></li>; })}{top && <li className="cat-offer-li"><Link href={`/offers?n=${top.b.size}`} className="cat-offer"><img src={asset('scenes/stack10-900.webp')} alt="" loading="lazy" width={900} height={619} /><span><b>{top.b.title} بـ <Money v={top.b.price} /></b>{top.on ? <>عوض <Money v={top.full} />، ومعاهم باقات أصغر.</> : 'العرض موقّف توّا، يرجع في الدورة الجاية.'}</span></Link></li>}</ul><CampaignBox /></div></Shell>;
}
