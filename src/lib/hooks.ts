import { useEffect, useRef, useState, type RefObject } from 'react';
import { finePointer } from './env';

/** Title, description and robots for the current route (the server also writes them into the HTML). */
export function useMeta(title: string, description?: string, noindex = false) {
  useEffect(() => {
    document.title = title;
    const set = (name: string, content: string) => { let m = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`); if (!m) { m = document.createElement('meta'); m.name = name; document.head.append(m); } m.content = content; };
    if (description) set('description', description); set('robots', noindex ? 'noindex, nofollow' : 'index, follow');
  }, [title, description, noindex]);
}
export function useInView<T extends Element>(margin = '0px', once = true): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null); const [seen, set] = useState(false);
  useEffect(() => { const el = ref.current; if (!el) return; const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { set(true); if (once) o.disconnect(); } else if (!once) set(false); }, { rootMargin: margin }); o.observe(el); return () => o.disconnect(); }, [margin, once]);
  return [ref, seen];
}
/** Buttons lean slightly towards a mouse pointer. Touch screens and reduced motion are left alone (CSS removes the transition). */
export function useMagnet<T extends HTMLElement>(strength = .22) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current; if (!el || !finePointer()) return;
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', `${(e.clientX - r.left - r.width / 2) * strength}px`); el.style.setProperty('--my', `${(e.clientY - r.top - r.height / 2) * strength}px`); };
    const out = () => { el.style.removeProperty('--mx'); el.style.removeProperty('--my'); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', out); return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', out); };
  }, [strength]);
  return ref;
}
/** Focus trap, Escape and scroll lock for drawers and dialogs. */
export function useDialog(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null); const last = useRef(close); last.current = close;
  useEffect(() => {
    if (!open) return; const el = ref.current; if (!el) return;
    const before = document.activeElement as HTMLElement | null; const items = () => [...el.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
    (el.querySelector<HTMLElement>('[data-autofocus]') ?? items()[0] ?? el).focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); last.current(); }
      if (e.key === 'Tab') { const f = items(); if (!f.length) return; const a = document.activeElement; if (e.shiftKey && a === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } }
    };
    document.addEventListener('keydown', key); const o = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.documentElement.style.overflow = o; before?.focus?.({ preventScroll: true }); };
  }, [open]);
  return ref;
}
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MONTHS = ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
/** Tunisian month names, Tunis time whatever the visitor's phone is set to. */
export function formatDate(t: number | string, style: 'date' | 'full' | 'short' = 'date') {
  const d = new Date((typeof t === 'number' ? t : Date.parse(t)) + 3600000); const day = `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; const time = `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  return style === 'short' ? day : style === 'date' ? `${day} ${d.getUTCFullYear()}` : `${DAYS[d.getUTCDay()]} ${day}، ${time}`;
}
