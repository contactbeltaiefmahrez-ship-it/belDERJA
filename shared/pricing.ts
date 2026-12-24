import type { AppliedOffer, Book, Bundle, CartLine, Campaign, Millimes, Quote, Settings } from './types.ts';
import { activeOffers, type ActiveOffers } from './campaigns.ts';

export interface PricingContext { books: Book[]; bundles: Bundle[]; campaigns: Campaign[]; settings: Settings; now: number }

export const unitPrice = (b: Book, s: Settings): Millimes => b.price ?? s.defaultPrice;

/** Best single-copy price while item campaigns run (never above the normal price). */
export function itemPrice(b: Book, s: Settings, offers: ActiveOffers): { price: Millimes; campaign: Campaign | null } {
  const base = unitPrice(b, s); let price = base; let campaign: Campaign | null = null;
  for (const o of offers.itemOffers) {
    if (!o.bookIds.includes(b.id)) continue;
    const p = o.offer.type === 'percent' ? Math.round((base * (100 - Math.min(90, Math.max(0, o.offer.value)))) / 100 / 100) * 100
      : o.offer.type === 'amount' ? base - o.offer.value : o.offer.value;
    if (p >= 0 && p < price) { price = p; campaign = o.campaign; }
  }
  return { price, campaign };
}

interface Copy { id: string; base: Millimes; price: Millimes; campaign: Campaign | null }
type Plan = { cost: Millimes; use: Map<string, number> };

/** Cheapest way to cover exactly k copies with "choice" bundles, for every k up to n. */
function choicePlans(n: number, bundles: Bundle[]): (Plan | null)[] {
  const best: (Plan | null)[] = Array(n + 1).fill(null);
  best[0] = { cost: 0, use: new Map() };
  for (let k = 1; k <= n; k++) for (const b of bundles) {
    const prev = b.size > 0 && b.size <= k ? best[k - b.size] : null;
    if (prev && (!best[k] || prev.cost + b.price < best[k]!.cost)) {
      const use = new Map(prev.use); use.set(b.id, (use.get(b.id) ?? 0) + 1); best[k] = { cost: prev.cost + b.price, use };
    }
  }
  return best;
}

/**
 * Price a cart. One rule, always in the customer's favour: each copy is counted once, either inside a bundle or at its
 * own (possibly discounted) price, and the cheapest valid combination wins. Discounts never stack on the same copy.
 */
export function quoteCart(lines: CartLine[], ctx: PricingContext): Quote {
  const offers = activeOffers(ctx.campaigns, ctx.bundles, ctx.books, ctx.now);
  const byId = new Map(ctx.books.filter((b) => b.visible).map((b) => [b.id, b]));
  const clean = lines.filter((l) => l.qty > 0 && byId.has(l.bookId));
  const copies: Copy[] = clean.flatMap((l) => {
    const b = byId.get(l.bookId)!; const { price, campaign } = itemPrice(b, ctx.settings, offers);
    return Array.from({ length: l.qty }, () => ({ id: b.id, base: unitPrice(b, ctx.settings), price, campaign }));
  });
  const choice = offers.bundles.filter((b) => b.kind === 'choice');
  const fixed = offers.bundles.filter((b) => b.kind === 'fixed' && b.bookIds.length > 0).slice(0, 8);
  const plans = choicePlans(copies.length, choice);

  type Best = { cost: Millimes; fixed: Bundle[]; choice: Map<string, number>; inBundle: Copy[]; single: Copy[] };
  let best: Best | null = null;
  const settle = (rest: Copy[], used: Bundle[], cost: Millimes) => {
    const sorted = [...rest].sort((a, b) => b.price - a.price || b.base - a.base);   // dearest copies go into the bundle first
    let singles = sorted.reduce((s, c) => s + c.price, 0);
    for (let k = 0; k <= sorted.length; k++) {
      if (k > 0) singles -= sorted[k - 1].price;
      const p = plans[k]; if (!p) continue;
      const total = cost + p.cost + singles;
      if (!best || total < best.cost) best = { cost: total, fixed: used, choice: p.use, inBundle: sorted.slice(0, k), single: sorted.slice(k) };
    }
  };
  const tryFixed = (i: number, rest: Copy[], used: Bundle[], cost: Millimes) => {
    settle(rest, used, cost);
    for (let j = i; j < fixed.length; j++) {
      const next = [...rest]; let ok = true;
      for (const id of fixed[j].bookIds) { const at = next.findIndex((c) => c.id === id); if (at < 0) { ok = false; break; } next.splice(at, 1); }
      if (ok && used.length < 12) tryFixed(j, next, [...used, fixed[j]], cost + fixed[j].price);
    }
  };
  tryFixed(0, copies, [], 0);
  const b = best as Best | null;

  const applied: AppliedOffer[] = [];
  if (b) {
    for (const f of b.fixed) {
      const full = f.bookIds.reduce((s, id) => s + unitPrice(byId.get(id)!, ctx.settings), 0);
      const same = applied.find((a) => a.id === f.id);
      if (same) { same.times++; same.fullPrice += full; same.price += f.price; same.saving += full - f.price; same.bookIds.push(...f.bookIds); }
      else applied.push({ kind: 'bundle', id: f.id, title: f.title, times: 1, bookIds: [...f.bookIds], fullPrice: full, price: f.price, saving: full - f.price });
    }
    let pool = [...b.inBundle];
    for (const [id, times] of [...b.choice].sort((x, y) => choice.find((c) => c.id === y[0])!.size - choice.find((c) => c.id === x[0])!.size)) {
      const def = choice.find((c) => c.id === id)!; const take = pool.slice(0, def.size * times); pool = pool.slice(def.size * times);
      const full = take.reduce((s, c) => s + c.base, 0);
      applied.push({ kind: 'bundle', id, title: def.title, times, bookIds: take.map((c) => c.id), fullPrice: full, price: def.price * times, saving: full - def.price * times });
    }
    for (const c of b.single) if (c.campaign && c.price < c.base) {
      const same = applied.find((a) => a.kind === 'item' && a.id === c.campaign!.id);
      if (same) { same.times++; same.fullPrice += c.base; same.price += c.price; same.saving += c.base - c.price; same.bookIds.push(c.id); }
      else applied.push({ kind: 'item', id: c.campaign.id, title: c.campaign.name, times: 1, bookIds: [c.id], fullPrice: c.base, price: c.price, saving: c.base - c.price });
    }
  }
  const subtotal = copies.reduce((s, c) => s + c.base, 0);
  const goods = b ? b.cost : 0;
  const d = ctx.settings.delivery;
  const delivery = !d.configured || d.fee === null ? null : d.freeFrom !== null && goods >= d.freeFrom ? 0 : d.fee;
  return {
    lines: clean.map((l) => { const k = byId.get(l.bookId)!; const u = unitPrice(k, ctx.settings); return { bookId: k.id, title: k.title, qty: l.qty, unit: u, total: u * l.qty }; }),
    count: copies.length, subtotal, offers: applied.filter((a) => a.saving > 0), discount: subtotal - goods, delivery, total: goods + (delivery ?? 0),
  };
}

/** "Add n more books and pay x": the next step that gives a better price per book. */
export function nextStep(lines: CartLine[], ctx: PricingContext): { add: number; total: Millimes; perBook: Millimes; cheaper: boolean } | null {
  const q = quoteCart(lines, ctx); if (!q.count) return null;
  const sizes = activeOffers(ctx.campaigns, ctx.bundles, ctx.books, ctx.now).bundles.filter((b) => b.kind === 'choice').map((b) => b.size).sort((a, b) => a - b);
  const goods = q.subtotal - q.discount;
  const target = sizes.find((s) => s > q.count); if (!target) return null;
  const filler = ctx.books.filter((b) => b.visible).sort((a, b) => a.order - b.order);
  if (!filler.length) return null;
  const more = [...lines]; for (let i = 0; i < target - q.count; i++) more.push({ bookId: filler[i % filler.length].id, qty: 1 });
  const n = quoteCart(more, ctx); const total = n.subtotal - n.discount;
  if (total / target >= goods / q.count) return null;
  return { add: target - q.count, total, perBook: Math.round(total / target), cheaper: total <= goods };
}
