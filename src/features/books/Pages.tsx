import { useState } from 'react';
import type { Book } from '@shared/types';
import { asset } from '@/lib/env';
import { useDialog } from '@/lib/hooks';

/** Real sample pages, readable at full size without 3D. */
export function Pages({ book }: { book: Book }) {
  const [at, set] = useState<number | null>(null); const ref = useDialog(at !== null, () => set(null)); const src = (n: number) => asset(`books/${book.id}/pages/${String(n).padStart(3, '0')}.webp`); const n = book.spreads.length;
  return <><ul className="spreads">{book.spreads.map((p, i) => <li key={p}><button type="button" onClick={() => set(i)} aria-label={`كبّر الصفحات ${p} و${p + 1}`}><img src={src(p)} alt="" loading="lazy" width={880} height={1249} /><img src={src(p + 1)} alt="" loading="lazy" width={880} height={1249} /></button><p className="small muted">صفحة {p} و{p + 1}</p></li>)}</ul>
    {at !== null && <div className="lightbox on-dark" role="dialog" aria-modal="true" aria-label={`صفحات من ${book.title}`} ref={ref}><div className="lb-bar"><button type="button" className="link" onClick={() => set(null)} data-autofocus>سكّر</button><span className="num">صفحة {book.spreads[at]} و{book.spreads[at] + 1}</span><span className="lb-nav"><button type="button" className="link" disabled={at === 0} onClick={() => set(at - 1)}>اللي قبل</button><button type="button" className="link" disabled={at === n - 1} onClick={() => set(at + 1)}>اللي بعد</button></span></div><div className="lb-pages">{[0, 1].map((k) => <img key={`${at}-${k}`} src={src(book.spreads[at] + k)} alt={`صفحة ${book.spreads[at] + k} من كتاب ${book.title}`} width={880} height={1249} />)}</div></div>}</>;
}
