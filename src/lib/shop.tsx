import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { Book, CartLine, PublicSnapshot, Quote } from '@shared/types';
import { activeOffers, headlineCampaign, type ActiveOffers } from '@shared/campaigns';
import { itemPrice, nextStep, quoteCart, unitPrice } from '@shared/pricing';
import { publicSeed } from '@shared/seed/store';
import { HttpShopApi, type ShopApi } from './api';
import { DemoApi, onDemoChange } from './demoApi';
import { IS_DEMO_BUILD, storage } from './env';
import { track } from './analytics';

/* ---------------------------------------------------------------- cart: kept in this browser, only book ids and quantities */
const CART_KEY = IS_DEMO_BUILD ? 'bd-demo:cart' : 'bd:cart';
let cart: CartLine[] = []; let cartReady = false; const EMPTY: CartLine[] = []; const cartListeners = new Set<() => void>();
function readCart(): CartLine[] {
  if (!cartReady) { cartReady = true; const s = storage.get<CartLine[]>(CART_KEY); cart = Array.isArray(s) ? s.filter((l) => l && typeof l.bookId === 'string' && l.qty > 0).map((l) => ({ bookId: l.bookId, qty: Math.floor(l.qty) })) : []; }
  return cart;
}
function writeCart(next: CartLine[]) { cart = next.filter((l) => l.qty > 0); storage.set(CART_KEY, cart); cartListeners.forEach((f) => f()); }
const subscribeCart = (f: () => void) => {
  const other = (e: StorageEvent) => { if (e.key === CART_KEY) { cartReady = false; readCart(); f(); } };
  cartListeners.add(f); addEventListener('storage', other); return () => { cartListeners.delete(f); removeEventListener('storage', other); };
};

/* ---------------------------------------------------------------- shop context */
interface Shop {
  api: ShopApi; snap: PublicSnapshot; fresh: boolean; offline: boolean; reload: () => void;
  /** Server-synchronised clock. */
  now: () => number;
  books: Book[]; book: (id: string) => Book | undefined; price: (b: Book) => { price: number; full: number };
  lines: CartLine[]; quote: Quote; step: ReturnType<typeof nextStep>; offers: ActiveOffers; headline: ReturnType<typeof headlineCampaign>;
  add: (ids: string[], from?: HTMLElement | null) => void; setQty: (id: string, qty: number) => void; clear: () => void;
  cartOpen: boolean; openCart: (open: boolean) => void;
  /** Called once the prerendered page is hydrated. Until then the shop shows what the page was written with: no live data, clock or saved cart. */
  start: () => void;
}
const Ctx = createContext<Shop | null>(null);
export function useShop() { const s = useContext(Ctx); if (!s) throw new Error('ShopProvider missing'); return s; }

/** Re-renders at the given pace. The first render uses the snapshot time, so server and browser markup agree. */
export function useNow(every = 1000) {
  const { now, snap } = useShop(); const [t, set] = useState(snap.serverTime);
  useEffect(() => { set(now()); const i = setInterval(() => set(now()), every); return () => clearInterval(i); }, [now, every]);
  return t;
}

export function ShopProvider({ children, initial, api: given }: { children: ReactNode; initial?: PublicSnapshot; api?: ShopApi }) {
  const api = useMemo<ShopApi>(() => given ?? (IS_DEMO_BUILD ? new DemoApi() : new HttpShopApi()), [given]);
  const [snap, setSnap] = useState<PublicSnapshot>(() => initial ?? publicSeed(Date.now()));
  const [fresh, setFresh] = useState(false); const [offline, setOffline] = useState(false); const [cartOpen, openCart] = useState(false); const [live, setLive] = useState(false); const start = useCallback(() => setLive(true), []);
  const skew = useRef(0);
  const reload = useCallback(() => {
    const sent = Date.now();
    api.snapshot().then((s) => { const back = Date.now(); skew.current = api.demo ? 0 : s.serverTime - (sent + back) / 2; setSnap(s); setFresh(true); setOffline(false); }).catch(() => { setOffline(true); setFresh(true); });
  }, [api]);
  useEffect(() => { if (!live) return; reload(); const un = api.demo ? onDemoChange(reload) : undefined; const vis = () => { if (document.visibilityState === 'visible') reload(); }; document.addEventListener('visibilitychange', vis); return () => { un?.(); document.removeEventListener('visibilitychange', vis); }; }, [api, reload, live]);
  const now = useCallback(() => Date.now() + skew.current, []);

  // Prices change at campaign boundaries: re-price exactly then, never on a refresh trick
  const [tick, setTick] = useState(() => snap.serverTime);
  useEffect(() => { if (live) setTick(now()); }, [snap, now, live]);
  const headline = useMemo(() => headlineCampaign(snap.campaigns, tick), [snap, tick]);
  const offers = useMemo(() => activeOffers(snap.campaigns, snap.bundles, snap.books, tick), [snap, tick]);
  useEffect(() => {
    if (!live) return;
    const edges = [...offers.running.map((r) => r.state.end), headline?.state.next ?? 0].filter((t) => t > now());
    if (!edges.length) return; const wait = Math.min(...edges) - now() + 250; const i = setTimeout(() => setTick(now()), Math.min(wait, 2 ** 31 - 1)); return () => clearTimeout(i);
  }, [offers, headline, now, live]);

  const stored = useSyncExternalStore(subscribeCart, readCart, () => EMPTY); const lines = live ? stored : EMPTY;
  const books = useMemo(() => snap.books.filter((b) => b.visible).sort((a, b) => a.order - b.order), [snap]);
  const quote = useMemo(() => quoteCart(lines, { ...snap, now: tick }), [lines, snap, tick]);
  const step = useMemo(() => nextStep(lines, { ...snap, now: tick }), [lines, snap, tick]);

  const value = useMemo<Shop>(() => ({
    api, snap, fresh, offline, reload, now, books, book: (id) => snap.books.find((b) => b.id === id),
    price: (b) => ({ price: itemPrice(b, snap.settings, offers).price, full: unitPrice(b, snap.settings) }),
    lines, quote, step, offers, headline,
    add(ids, from) {
      const max = snap.settings.checkout.maxQty; const next = readCart().map((l) => ({ ...l }));
      for (const id of ids) { const l = next.find((x) => x.bookId === id); if (l) l.qty = Math.min(max, l.qty + 1); else next.push({ bookId: id, qty: 1 }); }
      writeCart(next); if (from) flyToCart(from, snap.books.find((b) => b.id === ids[0])?.colour); track('add_to_cart', { items: ids });
    },
    setQty(id, qty) { const max = snap.settings.checkout.maxQty; const q = Math.max(0, Math.min(max, Math.floor(qty) || 0)); const has = readCart().some((l) => l.bookId === id); writeCart(has ? readCart().map((l) => l.bookId === id ? { ...l, qty: q } : l) : [...readCart(), { bookId: id, qty: q }]); },
    clear() { writeCart([]); },
    cartOpen, openCart, start,
  }), [api, snap, fresh, offline, reload, now, books, lines, quote, step, offers, headline, cartOpen, start]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** A nuqta in the book's colour flies from the button to the cart: the action shows where the book went. */
function flyToCart(from: HTMLElement, colour = '#E4432D') {
  const target = document.querySelector('[data-cart-button]'); if (!target || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const a = from.getBoundingClientRect(), b = target.getBoundingClientRect(); const el = document.createElement('i'); el.className = 'fly-nq'; el.style.background = colour; document.body.append(el);
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
  el.animate([{ transform: `translate(${x0}px,${y0}px) scale(.6)` }, { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 60}px) scale(1.5) rotate(180deg)`, offset: .55 }, { transform: `translate(${x1}px,${y1}px) scale(.4) rotate(360deg)` }], { duration: 650, easing: 'cubic-bezier(.4,0,.3,1)' }).onfinish = () => { el.remove(); target.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 260 }); };
}
