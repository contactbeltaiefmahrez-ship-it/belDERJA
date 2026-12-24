import { useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from 'react';
import { Link as WLink, useLocation } from 'wouter';
import { flushSync } from 'react-dom';
import { IS_DEMO_BUILD, prefersReducedMotion } from './env';

/** The static demo cannot rewrite paths, so it keeps the route in a plain hash: /books/projet ↔ #books--projet */
const toHash = (path: string) => { const p = path.split('?')[0].replace(/^\/|\/$/g, ''); return p ? '#' + p.replace(/\//g, '--') : '#home'; };
const fromHash = () => { const h = decodeURIComponent(location.hash.slice(1)); return !h || h === 'home' ? '/' : '/' + h.replace(/--/g, '/'); };
const sub = (f: () => void) => { addEventListener('hashchange', f); addEventListener('bd-nav', f); return () => { removeEventListener('hashchange', f); removeEventListener('bd-nav', f); }; };
let query = '';
export function useHashPath(): [string, (to: string, o?: { replace?: boolean }) => void] {
  const path = useSyncExternalStore(sub, fromHash, () => '/');
  return [path, (to, o) => { query = to.split('?')[1] ?? ''; const h = toHash(to); try { if (o?.replace) history.replaceState(null, '', h); else history.pushState(null, '', h); } catch { location.hash = h; } dispatchEvent(new Event('bd-nav')); }];
}
useHashPath.hrefs = toHash;
export const useSearchParam = (name: string) => useSyncExternalStore((f) => { addEventListener('popstate', f); addEventListener('bd-nav', f); return () => { removeEventListener('popstate', f); removeEventListener('bd-nav', f); }; }, () => new URLSearchParams(IS_DEMO_BUILD ? query : location.search).get(name), () => null);

/** The page-turn transition, when the browser has it and the visitor wants motion. */
function turn(run: () => void) {
  const doc = document as Document & { startViewTransition?: (f: () => void) => unknown };
  if (doc.startViewTransition && !prefersReducedMotion()) doc.startViewTransition(run); else run();
}
const land = (e: HTMLElement) => e.scrollIntoView({ behavior: 'instant', block: 'start' });
/** Runs once the element exists: the next page may still be fetching its code. Gives up quietly after ten seconds. */
function whenThere(id: string, f: (e: HTMLElement) => void, left = 600) {
  const e = document.getElementById(id); if (e) f(e); else if (left) requestAnimationFrame(() => whenThere(id, f, left - 1));
}
export function useGo() {
  const [, set] = useLocation();
  return (to: string, o: { replace?: boolean; section?: string } = {}) => turn(() => {
    flushSync(() => set(to, { replace: o.replace })); if (o.section) whenThere(o.section, land); else if (!to.includes('#')) scrollTo({ top: 0, behavior: 'instant' });
  });
}
export function Link({ href, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const go = useGo();
  const click = (e: MouseEvent<HTMLAnchorElement>) => { onClick?.(e); if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; e.preventDefault(); go(href); };
  return <WLink href={href} onClick={click} {...rest} />;
}
/** Go to a home section. Close ones scroll; far ones, or another page, turn the page instead of racing past everything in between. */
export function useSection() {
  const go = useGo(); const [path] = useLocation();
  return (id: string) => {
    if (path !== '/') return go('/', { section: id });
    const e = document.getElementById(id); if (!e) return;
    if (Math.abs(e.getBoundingClientRect().top) > innerHeight * 3) turn(() => land(e)); else e.scrollIntoView({ behavior: prefersReducedMotion() ? 'instant' : 'smooth', block: 'start' });
  };
}
