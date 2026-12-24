import { useEffect, type CSSProperties } from 'react';
import { asset } from '@/lib/env';
import { useMeta } from '@/lib/hooks';
import { bookMeta } from '@/lib/seo';
import { track } from '@/lib/analytics';
import { useShop } from '@/lib/shop';
import { Link } from '@/lib/router';
import { Shell } from '@/components/chrome';
import { AddButton, Cover3D, Figure, Money, Nq, Price } from '@/components/bits';
import { Reviews } from '@/features/home/Readers';
import { useBundles, CampaignBox } from '@/features/home/Offers';
import { booksCount } from '@shared/order';
import NotFound from '@/features/info/NotFound';
import { BookViewer } from './BookViewer';
import { Pages } from './Pages';

const RELATED: Record<string, string[]> = { projet: ['marketing', 'flous', 'ecommerce'], marketing: ['contenu', 'ecommerce', 'projet'], ecommerce: ['marketing', 'projet', 'flous'], flous: ['projet', 'freelance', 'ai'], ai: ['contenu', 'freelance', 'tawasol'], cuisine: ['gym', 'flous', 'tawasol'], gym: ['cuisine', 'tawasol', 'ai'], contenu: ['marketing', 'freelance', 'ai'], freelance: ['contenu', 'flous', 'tawasol'], tawasol: ['freelance', 'projet', 'ai'] };

export default function BookPage({ params }: { params: { id?: string } }) {
  const { snap, books, book, fresh } = useShop(); const b = book(params.id ?? ''); const ok = b?.visible; const meta = b ? bookMeta(b) : { title: 'belDERJA', description: '' }; useMeta(meta.title, meta.description, !ok);
  useEffect(() => { if (b && ok) track('product_view', { id: b.id }); }, [b?.id, ok]);
  const bundles = useBundles().filter((x) => x.on && x.b.size <= 5);
  if (!b || (!ok && fresh)) return <NotFound />;
  const c = snap.collections.find((x) => x.id === b.collectionId); const rel = (RELATED[b.id] ?? []).map(book).filter((x) => x?.visible); const more = rel.length ? rel : books.filter((x) => x.id !== b.id).slice(0, 3); const chapters = b.parts.reduce((n, p) => n + p.chapters.length, 0);
  return <Shell><article style={{ '--g': b.ground, '--c': b.colour, '--d': b.deep } as CSSProperties} className="bk">
    <section className={`bk-hero on-${b.on} ${b.on === 'paper' ? 'on-dark' : ''}`}><div className="wrap bk-top"><BookViewer book={b} /><div className="bk-id stack"><p className="bk-col">سلسلة {c?.name}، الكتاب {b.numberInCollection}</p><h1>{b.title}</h1><p className="lead">{b.subtitle}</p><div className="world-buy"><Price book={b} big /><AddButton ids={[b.id]} kind={b.on === 'paper' ? 'btn-white' : ''} magnetic open /></div>{bundles.length > 0 && <p className="bk-off">ومع كتب أخرين: {bundles.map(({ b: x }, i) => <span key={x.id}>{i > 0 && '، '}{booksCount(x.size)} بـ <Money v={x.price} /></span>)}. <Link href={`/offers?add=${b.id}`}>حضّر باقتك</Link></p>}</div></div></section>
    <section className="section"><div className="wrap bk-why"><div className="stack" style={{ '--s': '22px' } as CSSProperties}><h2>{b.why}</h2><p className="lead">{b.intro}</p></div><div className="bk-prob"><h3>المشكلة اللي يحلّها</h3><p>{b.problem}</p><Figure book={b} /></div></div></section>
    <section className="bk-learn"><div className="wrap"><div><h2>تكمّل الكتاب، تولّي تنجّم</h2><ul className="learn">{b.learn.map((l) => <li key={l}><Nq />{l}</li>)}</ul></div><div className="stack"><h3>شنوّة تخرج بيه</h3><p className="lead">{b.practical}</p><ul className="inc">{b.includes.map((x) => <li key={x}>{x}</li>)}</ul><h3>لشكون؟</h3><ul className="nlist">{b.audience.map((x) => <li key={x}>{x}</li>)}</ul>{b.note && <p className="notice">{b.note}</p>}</div></div></section>
    <section className="section" aria-labelledby="pg-t"><div className="wrap"><div className="split-head"><h2 id="pg-t">صفحات من داخل الكتاب</h2><p className="lead">هكّا يبانوا مطبوعين. كبّرهم واقرا.</p></div><Pages book={b} /></div></section>
    <section className="bk-toc"><div className="wrap toc-grid"><div className="stack"><h2>المحتوى</h2><p>{chapters} فصل في {b.parts.length} أجزاء، ومعاهم اللي تحتاجو باش تطبّق.</p></div><div>{b.parts.map((p, i) => <details key={p.title} open={i === 0}><summary><Nq />{p.title}</summary><ol>{p.chapters.map((x) => <li key={x.page}><span className="num toc-n">{x.num}</span><span>{x.title}</span><i aria-hidden="true" /><span className="num"><span className="sr">صفحة </span>{x.page}</span></li>)}</ol></details>)}<ol className="toc-extra">{b.extras.map((x) => <li key={x.page}><span className="toc-n"><Nq /></span><span>{x.title}</span><i aria-hidden="true" /><span className="num"><span className="sr">صفحة </span>{x.page}</span></li>)}</ol></div></div></section>
    <section className="bk-phys"><img src={asset('scenes/closeup.webp')} srcSet={`${asset('scenes/closeup-900.webp')} 900w, ${asset('scenes/closeup.webp')} 1600w`} sizes="(max-width: 899px) 100vw, 58vw" alt="كعوب كتب belDERJA من قريب، والورق باين" loading="lazy" width={1600} height={1100} /><div><h2>كتاب ورق، تشدّو بيدّك</h2><dl className="specs"><div><dt>الصفحات</dt><dd className="num">{b.specs.pages}</dd></div><div><dt>القياس</dt><dd>A5، <bdi className="num">{b.specs.widthMm} × {b.specs.heightMm}</bdi> ملم</dd></div><div><dt>الداخل</dt><dd>{b.specs.colourInterior ? 'بالألوان' : 'أبيض وأسود'}</dd></div><div><dt>اللغة</dt><dd>دارجة تونسية</dd></div><div><dt>المؤلّف</dt><dd>محرز باللطيف</dd></div><div><dt>السلسلة</dt><dd>{c?.name}، <bdi>{b.code}</bdi></dd></div></dl><p className="hint">{snap.settings.delivery.text}</p></div></section>
    <section className={`bk-quote on-${b.on}`}><img src={asset(`scenes/world-${b.id}.webp`)} srcSet={`${asset(`scenes/world-${b.id}-700.webp`)} 700w, ${asset(`scenes/world-${b.id}.webp`)} 1400w`} sizes="100vw" alt={`كتاب ${b.title} واقف قدّام رسمة الغلاف مكبّرة`} loading="lazy" width={1400} height={896} /><blockquote className="wrap"><p>«{b.excerpt.text}»</p><footer>من الكتاب، صفحة {b.excerpt.page}</footer></blockquote></section>
    <section className="section"><div className="wrap bk-end"><Reviews bookId={b.id} title="شنوّة قالو اللي قراوه" /><div><h2 className="h-m">يمشيو معاه</h2><ul className="rel">{more.map((x) => x && <li key={x.id}><Link href={`/books/${x.id}`}><Cover3D book={x} sizes="160px" /><b>{x.title}</b></Link><AddButton ids={[x.id]} label="زيد" done="تزاد" kind="btn-s btn-line" /></li>)}</ul></div></div><div className="wrap"><CampaignBox /></div></section>
    <div className="buy-bar"><span><b>{b.title}</b><Price book={b} /></span><AddButton ids={[b.id]} open /></div></article></Shell>;
}
