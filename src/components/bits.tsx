import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type ButtonHTMLAttributes } from 'react';
import type { Book } from '@shared/types';
import { formatMoney } from '@shared/money';
import { splitRemaining } from '@shared/campaigns';
import { asset } from '@/lib/env';
import { useMagnet, formatDate } from '@/lib/hooks';
import { useNow, useShop } from '@/lib/shop';

export const Nq = ({ className = '' }: { className?: string }) => <i className={`nq ${className}`} aria-hidden="true" />;
export const Money = ({ v, className = '' }: { v: number; className?: string }) => { const { snap } = useShop(); return <span className={`num ${className}`}>{formatMoney(v, snap.settings.currency.label)}</span>; };
export const Loader = ({ label = 'لحظة…' }: { label?: string }) => <span className="loader" role="status" aria-label={label}><i /><i /><i /></span>;

export function Button({ children, kind = '', magnetic = false, nuqta = false, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: string; magnetic?: boolean; nuqta?: boolean }) {
  const ref = useMagnet<HTMLButtonElement>(magnetic ? .2 : 0);
  return <button ref={ref} type="button" className={`btn ${kind} ${className}`} {...rest}>{nuqta && <Nq />}{children}</button>;
}

/** The real cover, flat. Replacement images uploaded in the dashboard take over everywhere. */
export function Cover({ book, sizes = '240px', eager = false, className = '', alt }: { book: Book; sizes?: string; eager?: boolean; className?: string; alt?: string }) {
  const base = `books/${book.id}/front-`; const o = book.coverOverride;
  return <img className={`cover ${className}`} style={{ background: book.colour }} width={360} height={511} loading={eager ? 'eager' : 'lazy'} decoding="async" alt={alt ?? `غلاف كتاب «${book.title}»`}
    src={o ?? asset(`${base}360.webp`)} srcSet={o ? undefined : `${asset(`${base}360.webp`)} 360w, ${asset(`${base}640.webp`)} 640w, ${asset(`${base}1000.webp`)} 1000w`} sizes={sizes} />;
}
/** Lightweight book in CSS 3D: real cover, real spine, paper edge. Used in lists and wherever the live scene is off. */
export function Cover3D({ book, sizes, eager, angle = -26, className = '' }: { book: Book; sizes?: string; eager?: boolean; angle?: number; className?: string }) {
  return <span className={`b3 ${className}`} style={{ '--a': `${angle}deg`, '--c': book.colour } as CSSProperties}><span className="b3-in">
    <Cover book={book} sizes={sizes} eager={eager} /><i className="b3-spine" style={{ backgroundImage: `url(${asset(`books/${book.id}/spine-up.webp`)})` }} aria-hidden="true" /><i className="b3-pages" aria-hidden="true" /></span></span>;
}

/** Width and height of each printed figure, so the page keeps its place while they load. */
const FIGURE: Record<string, [number, number]> = { projet: [1213, 610], marketing: [1213, 600], ecommerce: [1213, 594], flous: [1213, 460], ai: [1213, 313], cuisine: [1213, 567], gym: [1213, 533], contenu: [1000, 443], freelance: [1213, 477], tawasol: [1213, 394] };
/** A real diagram or table from inside the book, with its page number. */
export function Figure({ book: b, lead = '' }: { book: Book; lead?: string }) {
  const [w, h] = FIGURE[b.id] ?? [1213, 600];
  return <figure className="insert"><img src={asset(`books/${b.id}/figure.webp`)} alt={b.figure.alt} loading="lazy" decoding="async" width={w} height={h} /><figcaption>{b.figure.caption}. {lead}صفحة {b.figure.page}.</figcaption></figure>;
}

export function Price({ book, big = false }: { book: Book; big?: boolean }) {
  const { price } = useShop(); const p = price(book);
  return <span className={`price ${big ? 'price-big' : ''}`}>{p.price < p.full && <><s><span className="sr">السوم العادي </span><Money v={p.full} /></s> <span className="sr">السوم توّا </span></>}<Money v={p.price} /></span>;
}

export function AddButton({ ids, label = 'زيد للسلّة', done = 'تزاد للسلّة', kind = '', className = '', open = false, magnetic = false, children }: { ids: string[]; label?: string; done?: string; kind?: string; className?: string; open?: boolean; magnetic?: boolean; children?: ReactNode }) {
  const { add, openCart, book } = useShop(); const [ok, set] = useState(false); const timer = useRef(0); const ref = useMagnet<HTMLButtonElement>(magnetic ? .2 : 0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const name = ids.length === 1 ? ` «${book(ids[0])?.title ?? ''}»` : '';
  return <button ref={ref} type="button" className={`btn ${kind} ${className} ${ok ? 'is-ok' : ''}`} onClick={(e) => { add(ids, e.currentTarget); set(true); clearTimeout(timer.current); timer.current = window.setTimeout(() => set(false), 1500); if (open) setTimeout(() => openCart(true), 380); }}>
    <Nq /><span>{ok ? done : children ?? label}</span><span className="sr">{name}</span><span className="sr" aria-live="polite">{ok ? `${done}${name}` : ''}</span></button>;
}

/** Time left before the real deadline. The digits are decorative for screen readers; the date is what they hear. */
export function Countdown({ to, prefix, compact = false }: { to: number; prefix?: string; compact?: boolean }) {
  const t = useNow(1000); const r = splitRemaining(to - t); const two = (n: number) => String(n).padStart(2, '0');
  if (compact) return <span className="cd-line"><span aria-hidden="true">{prefix} <bdi className="num ltr">{two(r.hours)}:{two(r.minutes)}:{two(r.seconds)}</bdi></span><span className="sr">{prefix} {formatDate(to, 'full')}</span></span>;
  return <div className="cd"><p className="sr">{prefix} {formatDate(to, 'full')}</p><div className="cd-row" aria-hidden="true">{([[r.hours, 'ساعة'], [r.minutes, 'دقيقة'], [r.seconds, 'ثانية']] as const).map(([v, l]) => <span key={l}><b className="num">{two(v)}</b><i>{l}</i></span>)}</div></div>;
}

/** Says exactly how the current campaign works: when it stops, what happens next, that it comes back. */
export function CampaignTerms() {
  const { headline } = useShop(); if (!headline) return null; const { campaign: c, state: s } = headline; const at = (t: number) => <time dateTime={new Date(t).toISOString()}>{formatDate(t, 'full')}</time>;
  if (s.phase !== 'running') return <p>العرض موقّف توّا والسوم عادي. {s.next && <>الدورة الجاية تبدا {at(s.next)}.</>}</p>;
  if (c.recurring && s.next) return c.pauseHours > 0 ? <p>عرض دوري: الدورة هاذي توفى {at(s.end)}. مبعد يرجع السوم العادي، والدورة الجاية تبدا {at(s.next)}.</p> : <p>عرض دوري: الدورة هاذي توفى {at(s.end)}، ومبعد تبدا دورة جديدة بنفس الشروط.</p>;
  return <p>العرض يوفى {at(s.end)}. مبعد يرجع السوم العادي.</p>;
}
export function Qty({ value, onChange, label, max }: { value: number; onChange: (n: number) => void; label: string; max: number }) {
  return <div className="qty" role="group" aria-label={`العدد: ${label}`}><button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="زيد واحد">+</button><output className="num" aria-live="polite">{value}</output><button type="button" onClick={() => onChange(value - 1)} aria-label={value === 1 ? 'نحّي من السلّة' : 'نقّص واحد'}>−</button></div>;
}
