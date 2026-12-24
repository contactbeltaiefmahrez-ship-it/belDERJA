import { useState, type CSSProperties } from 'react';
import { useShop } from '@/lib/shop';
import { Link } from '@/lib/router';
import { asset } from '@/lib/env';
import { useInView } from '@/lib/hooks';
import { Cover, Price } from '@/components/bits';

/** The visitor says what they want to do; the collection answers in its own colour. */
export function Collections() {
  const { snap, books } = useShop(); const [open, set] = useState<string | null>(null); const [ref, seen] = useInView<HTMLUListElement>('400px');
  const list = [...snap.collections].sort((a, b) => a.order - b.order).map((c) => ({ c, items: books.filter((b) => b.collectionId === c.id) })).filter((x) => x.items.length);
  return <section className="needs section" id="collections" aria-labelledby="needs-t"><div className="wrap"><div className="split-head"><h2 id="needs-t">{snap.content.collections.title}</h2><p className="lead">{snap.content.collections.text}</p></div>
    <ul className="need-list" ref={ref}>{list.map(({ c, items }) => { const on = open === c.id; return <li key={c.id} className={`need on-${c.on} ${on ? 'is-open' : ''}`} style={{ '--c': c.colour, '--d': c.deep } as CSSProperties} onPointerEnter={(e) => { if (e.pointerType === 'mouse') set(c.id); }}>
      <button type="button" aria-expanded={on} aria-controls={`n-${c.id}`} onClick={() => set(on ? null : c.id)}><span className="need-verb">{c.need}</span><span className="need-name">{c.name}</span></button>
      <div className="need-body" id={`n-${c.id}`} inert={!on}><div className="need-in"><div className="need-text"><p className="lead">{c.description}</p><ul>{items.map((b) => <li key={b.id}><Link href={`/books/${b.id}`} className="need-book"><Cover book={b} sizes="64px" alt="" /><span><b>{b.title}</b><Price book={b} /></span></Link></li>)}</ul></div>{seen && <img className="need-scene" src={asset(`scenes/world-${items[0].id}-700.webp`)} alt="" loading="lazy" width={700} height={448} />}</div></div></li>; })}</ul>
  </div></section>;
}
