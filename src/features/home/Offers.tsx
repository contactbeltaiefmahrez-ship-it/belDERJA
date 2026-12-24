import { type CSSProperties } from 'react';
import { asset } from '@/lib/env';
import type { Bundle } from '@shared/types';
import { booksCount } from '@shared/order';
import { useShop } from '@/lib/shop';
import { Link } from '@/lib/router';
import { AddButton, CampaignTerms, Countdown, Cover, Money } from '@/components/bits';

/** Bundles to show: usable ones, plus those waiting for the next round (at their future price, clearly said). */
export function useBundles() {
  const { snap, offers, headline } = useShop(); const list = snap.bundles.filter((b) => b.active && b.kind === 'choice').sort((a, b) => a.size - b.size);
  return list.map((b) => ({ b, on: offers.bundles.some((x) => x.id === b.id), full: b.size * snap.settings.defaultPrice, back: headline && headline.state.phase !== 'running' && headline.campaign.bundleIds.includes(b.id) ? headline.state.next : null })).filter((x) => x.on || x.back);
}
const IMG = (n: number) => `scenes/bundle-${n <= 2 ? 2 : n <= 3 ? 3 : n <= 7 ? 5 : 10}.webp`;
export function BandPile({ b, full }: { b: Bundle; full: number }) {
  return <span className="band-pile" data-n={b.size <= 2 ? 2 : b.size <= 3 ? 3 : b.size <= 7 ? 5 : 10}><img src={asset(IMG(b.size))} alt="" loading="lazy" width={900} height={589} /><span className="band"><b><Money v={b.price} /></b>{full > b.price && <s><Money v={full} /></s>}</span></span>;
}
/** Ready-made packs created in the dashboard: exactly these books, one price. Nothing shows until one exists. */
export function FixedPacks() {
  const { snap, offers, book, price } = useShop();
  const list = snap.bundles.filter((b) => b.active && b.kind === 'fixed' && offers.bundles.some((x) => x.id === b.id)).sort((a, b) => a.order - b.order).map((b) => ({ b, inside: b.bookIds.flatMap((id) => { const x = book(id); return x?.visible ? [x] : []; }) })).filter((x) => x.inside.length && x.inside.length === x.b.bookIds.length);
  if (!list.length) return null;
  return <div className="packs"><h3 className="h-m">باقات حاضرة</h3><ul>{list.map(({ b, inside }) => { const full = inside.reduce((n, x) => n + price(x).full, 0); return <li key={b.id}><span className="pack-covers">{inside.map((x) => <Cover key={x.id} book={x} sizes="80px" alt="" />)}</span><div className="pack-t"><h4>{b.title}</h4>{b.description && <p>{b.description}</p>}<p className="small muted">{inside.map((x) => x.title).join('، ')}</p></div><p className="price price-big">{full > b.price && <s><span className="sr">السوم العادي </span><Money v={full} /></s>} <Money v={b.price} /></p><AddButton ids={b.bookIds} label="زيد الباقة" done="تزادت" open /></li>; })}</ul></div>;
}
export function CampaignBox() {
  const { headline } = useShop(); if (!headline) return null; const run = headline.state.phase === 'running'; const to = run ? headline.state.end : headline.state.next;
  return <div className="camp"><div><h3>{headline.campaign.name}</h3><CampaignTerms /></div>{to && <Countdown to={to} prefix={run ? 'العرض يوفى' : 'الدورة الجاية تبدا'} />}</div>;
}
export function Offers() {
  const { snap } = useShop(); const list = useBundles();
  return <section className="offers section" id="offers" aria-labelledby="off-t"><div className="wrap"><div className="split-head"><h2 id="off-t">{snap.content.bundles.title}</h2><p className="lead">{snap.content.bundles.text}</p></div>
    {list.length ? <ul className="off-list">{list.map(({ b, on, full }) => <li key={b.id} style={{ '--n': b.size } as CSSProperties}><Link href={`/offers?n=${b.size}`} className="off"><BandPile b={b} full={full} /><span className="off-t"><b>{b.title}</b><span>{b.description}</span></span><span className="off-n"><span>الكتاب يولّي بـ <Money v={Math.round(b.price / b.size)} /></span><span className="save">{on ? 'تربح' : 'كي يرجع العرض تربح'} <Money v={full - b.price} /></span></span><span className="btn btn-line btn-s">{on ? `اختار ${booksCount(b.size)}` : 'حضّر باقتك'}</span></Link></li>)}</ul>
      : <p className="lead">ما فمّاش باقات توّا. السوم <Money v={snap.settings.defaultPrice} /> للكتاب.</p>}
    <FixedPacks /><CampaignBox /></div></section>;
}
