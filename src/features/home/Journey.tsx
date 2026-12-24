import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Book } from '@shared/types';
import { asset } from '@/lib/env';
import { useShop } from '@/lib/shop';
import { Link, useGo, useSection } from '@/lib/router';
import { useInView, useMagnet } from '@/lib/hooks';
import { AddButton, Cover, Cover3D, Figure, Nq, Price } from '@/components/bits';
import { Story } from './Story';
import type { HomeStage } from '@/three/homeStage';

/** Hero, the pile of ten, the story and the ten worlds share one live scene that follows ordinary page elements. */
export function Journey() {
  const { books } = useShop(); const root = useRef<HTMLDivElement>(null); const [mode, setMode] = useState<'still' | 'loading' | 'live'>('still'); const [tip, setTip] = useState<{ id: string; x: number; y: number } | null>(null); const go = useGo(); const pick = useRef(go); pick.current = go;
  const ids = books.map((b) => b.id).join();
  useEffect(() => {
    let stage: HomeStage | null = null, off = false; const el = root.current!; const canvas = document.createElement('canvas'); canvas.className = 'stage-canvas'; canvas.setAttribute('aria-hidden', 'true'); const host = el.querySelector<HTMLElement>('.stage')!;
    const boot = async () => {
      const { wants3D } = await import('@/three/engine'); if (off || !wants3D()) return; setMode('loading'); const { HomeStage } = await import('@/three/homeStage'); if (off) return; host.append(canvas);
      try { stage = new HomeStage(canvas, host, el, books, { onHover: (id, x, y) => setTip((t) => id ? { id, x, y } : t === null ? t : null), onPick: (id) => pick.current(`/books/${id}`), onLive: () => { if (!off) setMode('live'); } }); } catch { canvas.remove(); setMode('still'); return; }
      const see = new IntersectionObserver(([e]) => { host.hidden = !e.isIntersecting; if (e.isIntersecting) stage?.start(); else stage?.stop(); }); see.observe(el); const size = new ResizeObserver(() => stage?.resize()); size.observe(host);
      const vis = () => { if (document.hidden) stage?.stop(); else if (!host.hidden) stage?.start(); }; document.addEventListener('visibilitychange', vis); canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stage?.stop(); setMode('still'); });
      clean = () => { see.disconnect(); size.disconnect(); document.removeEventListener('visibilitychange', vis); };
    };
    let clean = () => {}; const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 200)); const h = idle(() => void boot(), { timeout: 1500 });
    return () => { off = true; (window.cancelIdleCallback ?? clearTimeout)(h as number); clean(); stage?.dispose(); canvas.remove(); };
  }, [ids]);
  const t = tip && books.find((b) => b.id === tip.id);
  return <div className="journey" data-3d={mode} ref={root}>
    <div className="stage" aria-hidden="true" />
    {t && <p className="book-tip" style={{ left: tip.x, top: tip.y }} aria-hidden="true"><b>{t.title}</b><Price book={t} /></p>}
    <Hero /><Pile /><Story /><div id="worlds">{books.map((b, i) => <World key={b.id} book={b} index={i} total={books.length} />)}</div>
  </div>;
}

function Hero() {
  const { snap } = useShop(); const h = snap.content.hero; const go = useSection(); const m = useMagnet<HTMLButtonElement>();
  return <section className="hero on-dark" aria-labelledby="hero-t">
    <div className="wrap hero-grid"><div className="hero-text" data-hero-text><h1 id="hero-t">{h.title}</h1><p>{h.text}</p>
      <div className="hero-cta"><button ref={m} type="button" className="btn" onClick={() => go('books')}><Nq />{h.primary}</button><button type="button" className="link" onClick={() => go('order')}>{h.secondary}</button></div></div>
      <div className="hero-slot" data-hero-slot><picture className="hero-poster" aria-hidden="true"><source media="(max-width: 899px)" srcSet={`${asset('scenes/hero-p-700.webp')} 700w, ${asset('scenes/hero-p.webp')} 1100w`} sizes="140vw" width={1100} height={1063} /><img src={asset('scenes/hero-l.webp')} srcSet={`${asset('scenes/hero-l-1100.webp')} 1100w, ${asset('scenes/hero-l.webp')} 1800w`} sizes="84vw" alt="" fetchPriority="high" width={1800} height={1562} /></picture></div></div>
  </section>;
}

/** The catalogue as a real pile: each row is the book's own printed spine. */
function Pile() {
  const { snap, books } = useShop(); const [ref, seen] = useInView<HTMLDivElement>('0px 0px -12% 0px');
  return <section className="pile-sec" id="books" aria-labelledby="pile-t"><div className="wrap"><div className="pile-head"><h2 id="pile-t">{snap.content.books.title}</h2><p className="lead">{snap.content.books.text}</p></div>
    <div ref={ref} className={`pile ${seen ? 'is-in' : ''}`}><ol>{books.map((b, i) => <li key={b.id} data-pile={b.id} className={`spine on-${b.on}`} style={{ '--c': b.colour, '--i': i, '--x': `${[0, 14, -10, 6, -16, 10, -4, 16, -12, 4][i % 10]}px`  } as CSSProperties}><i className="spine-art" style={{ backgroundImage: `url(${asset(`books/${b.id}/spine.webp`)})` }} aria-hidden="true" />
      <Link href={`/books/${b.id}`} className="spine-link"><span className="spine-cover" aria-hidden="true"><Cover book={b} sizes="200px" alt="" /></span><span className="spine-title">{b.title}</span><span className="spine-need">{b.need}</span></Link>
      <span className="spine-end"><Price book={b} /><AddButton ids={[b.id]} label="زيد" done="تزاد" kind="btn-s" /></span></li>)}</ol></div>
  </div></section>;
}

const MODULE: Record<string, 'figure' | 'excerpt'> = { projet: 'figure', marketing: 'excerpt', ecommerce: 'figure', flous: 'figure', ai: 'figure', cuisine: 'excerpt', gym: 'figure', contenu: 'excerpt', freelance: 'figure', tawasol: 'excerpt' };

/** One book, one world: its own colour, its own artwork lifted into space, one real thing from inside. */
function World({ book: b, index, total }: { book: Book; index: number; total: number }) {
  const { snap } = useShop(); const c = snap.collections.find((x) => x.id === b.collectionId); const side = index % 2 ? 'flip' : ''; const mod = MODULE[b.id] ?? 'excerpt';
  return <article className={`world on-${b.on} ${b.on === 'paper' ? 'on-dark' : ''} ${side}`} data-spread={b.id} id={`w-${b.id}`} style={{ '--g': b.ground, '--c': b.colour } as CSSProperties} aria-labelledby={`wt-${b.id}`}>
    <div className="wrap world-grid"><div className="world-stage"><Link href={`/books/${b.id}`} className="world-slot" data-slot={b.id} tabIndex={-1} aria-hidden="true"><Cover3D book={b} sizes="(max-width: 899px) 60vw, 30vw" angle={index % 2 ? -30 : 24} /></Link></div>
      <div className="world-text"><p className="world-col">سلسلة {c?.name}</p><h2 id={`wt-${b.id}`}><Link href={`/books/${b.id}`}>{b.title}</Link></h2><p className="lead">{b.pitch}</p>
        {mod === 'figure' ? <Figure book={b} lead="من الكتاب، " />
          : <blockquote className="pull"><p>«{b.excerpt.text}»</p><footer>من الكتاب، صفحة {b.excerpt.page}</footer></blockquote>}
        <div className="world-learn"><h3>في الكتاب تتعلّم كيفاش</h3><ul className="nlist">{b.learn.slice(0, 4).map((l) => <li key={l}>{l}</li>)}</ul></div>
        <div className="world-buy"><Price book={b} big /><AddButton ids={[b.id]} kind={b.on === 'paper' ? 'btn-white' : ''} magnetic /><Link href={`/books/${b.id}`} className="link">حلّ الكتاب وشوف</Link></div></div></div>
    <p className="sr">{index + 1} من {total}</p>
  </article>;
}
