import { useEffect, useRef, useState } from 'react';
import type { Book } from '@shared/types';
import type { View, ViewerStage } from '@/three/viewerStage';
import { Cover3D } from '@/components/bits';

const VIEWS: [View, string][] = [['front', 'الوجه'], ['spine', 'الجنب'], ['back', 'الظهر'], ['open', 'حلّ الكتاب']];
/** Turn the book, read its back, open it on real pages. Every control is a normal button, so no gesture is ever required. */
export function BookViewer({ book }: { book: Book }) {
  const host = useRef<HTMLDivElement>(null), slot = useRef<HTMLDivElement>(null), stage = useRef<ViewerStage | null>(null); const [mode, setMode] = useState<'still' | 'live'>('still'); const [view, setView] = useState<View>('front'); const [page, setPage] = useState(0); const [css, setCss] = useState(-26);
  useEffect(() => {
    let off = false, clean = () => {}; const canvas = document.createElement('canvas'); canvas.className = 'viewer-canvas'; canvas.setAttribute('aria-hidden', 'true');
    void (async () => {
      const { wants3D } = await import('@/three/engine'); if (off || !wants3D()) return; const { ViewerStage } = await import('@/three/viewerStage'); if (off || !host.current || !slot.current) return; host.current.prepend(canvas);
      let s: ViewerStage; try { s = new ViewerStage(canvas, host.current, slot.current, book, host.current); } catch { canvas.remove(); return; } stage.current = s; s.onReady = () => { if (!off) setMode('live'); }; s.onPage = (i) => { if (!off) setPage(i); };
      const see = new IntersectionObserver(([e]) => { if (e.isIntersecting && !document.hidden) s.start(); else s.stop(); }); see.observe(host.current); const size = new ResizeObserver(() => s.resize()); size.observe(host.current); const vis = () => { if (document.hidden) s.stop(); else s.start(); }; document.addEventListener('visibilitychange', vis); canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); s.stop(); setMode('still'); });
      clean = () => { see.disconnect(); size.disconnect(); document.removeEventListener('visibilitychange', vis); s.dispose(); };
    })();
    return () => { off = true; clean(); stage.current = null; canvas.remove(); };
  }, [book]);
  const choose = (v: View) => { setView(v); void stage.current?.setView(v); setCss(v === 'front' ? 0 : v === 'spine' ? -62 : -26); };
  const list = mode === 'live' ? VIEWS : VIEWS.slice(0, 2); const p = book.spreads[page];
  return <div className="viewer" ref={host} data-mode={mode} data-view={view}><div className="viewer-slot" ref={slot}><Cover3D book={book} sizes="(max-width: 899px) 60vw, 34vw" eager angle={css} /></div>
    <div className="viewer-bar"><div className="seg" role="group" aria-label="كيفاش تحبّ تشوف الكتاب">{list.map(([v, l]) => <button key={v} type="button" aria-pressed={view === v} onClick={() => choose(v)}>{l}</button>)}</div>
      {view === 'open' ? <div className="leaf-nav"><button type="button" onClick={() => void stage.current?.go(page - 1)} disabled={page === 0}>الصفحات اللي قبل</button><span className="num" aria-live="polite">صفحة {p} و{p + 1}</span><button type="button" onClick={() => void stage.current?.go(page + 1)} disabled={page >= book.spreads.length - 1}>اللي بعد</button></div> : mode === 'live' && <p className="viewer-hint">دوّر الكتاب بيدّك، ولّا اختار جهة.</p>}</div></div>;
}
