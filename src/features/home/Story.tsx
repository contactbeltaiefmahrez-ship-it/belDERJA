import { useEffect, useRef } from 'react';
import { useShop } from '@/lib/shop';
import { prefersReducedMotion } from '@/lib/env';
import { LETTERS } from './letters';

/** ڨ ڥ پ: three letters everyday Tunisian needs. Their dots drop into place as the page moves. */
export function Story() {
  const { snap } = useShop(); const s = snap.content.story; const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current!; const dots = [...el.querySelectorAll<SVGPathElement>('[data-dot]')]; if (prefersReducedMotion()) return; let raf = 0;
    const draw = () => { raf = 0; const r = el.getBoundingClientRect(); const p = (innerHeight * .82 - r.top) / (innerHeight * .95); dots.forEach((d, i) => { const t = Math.min(1, Math.max(0, p * 1.55 - i * .09)); const b = t < 1 ? 1 - (1 - t) ** 3 : 1; d.style.transform = `translateY(${(1 - b) * 1500}px) rotate(${(1 - b) * 220}deg)`; d.style.opacity = String(Math.min(1, t * 5)); }); };
    const on = () => { if (!raf) raf = requestAnimationFrame(draw); }; draw(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on); return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, []);
  let n = 0;
  return <section className="story on-dark" id="story" aria-labelledby="story-t" ref={ref}><div className="wrap story-grid">
    <div className="letters" role="img" aria-label="ڨ ڥ پ">{LETTERS.map((l) => <svg key={l.ch} viewBox={`-20 -960 ${l.w + 40} 1360`} aria-hidden="true" style={{ flexGrow: l.w + 40 }}><g transform="scale(1 -1)"><path d={l.base} />{l.dots.map((d) => { const first = d === l.dots[0]; return <path key={d.d} d={d.d} data-dot={n++} className={first ? 'dot-1' : 'dot'} />; })}</g></svg>)}</div>
    <div className="story-text"><h2 id="story-t">{s.title}</h2>{s.lines.map((l) => <p key={l}>{l}</p>)}</div>
    <p className="story-close">{s.closing}</p>
  </div></section>;
}
