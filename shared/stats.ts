import type { Bundle, Order, OrderStatus } from './types.ts';
import { OPEN_STATUSES } from './order.ts';

export interface Overview {
  orders: number; revenue: number; average: number; pending: number; open: number; copies: number;
  byStatus: { status: OrderStatus; count: number }[];
  topBooks: { id: string; copies: number }[];
  topBundles: { id: string; title: string; times: number }[];
  daily: { day: string; orders: number; revenue: number }[];
}
const LOST: OrderStatus[] = ['cancelled', 'returned'];
const dayOf = (iso: string) => new Date(Date.parse(iso) + 3_600_000).toISOString().slice(0, 10);

/** Dashboard figures. Cancelled and returned orders are counted as orders but not as revenue. */
export function overview(orders: Order[], bundles: Bundle[], now: number, days = 14): Overview {
  const kept = orders.filter((o) => !LOST.includes(o.status));
  const revenue = kept.reduce((s, o) => s + o.quote.total, 0);
  const books = new Map<string, number>(); const packs = new Map<string, number>(); const status = new Map<OrderStatus, number>();
  for (const o of orders) status.set(o.status, (status.get(o.status) ?? 0) + 1);
  for (const o of kept) {
    for (const l of o.quote.lines) books.set(l.bookId, (books.get(l.bookId) ?? 0) + l.qty);
    for (const a of o.quote.offers) if (a.kind === 'bundle') packs.set(a.id, (packs.get(a.id) ?? 0) + a.times);
  }
  const daily = Array.from({ length: days }, (_, i) => ({ day: dayOf(new Date(now - (days - 1 - i) * 86400000).toISOString()), orders: 0, revenue: 0 }));
  for (const o of orders) { const d = daily.find((x) => x.day === dayOf(o.createdAt)); if (d) { d.orders++; if (!LOST.includes(o.status)) d.revenue += o.quote.total; } }
  const order: OrderStatus[] = ['new', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled', 'returned'];
  return {
    orders: orders.length, revenue, average: kept.length ? Math.round(revenue / kept.length) : 0, pending: status.get('new') ?? 0,
    open: orders.filter((o) => OPEN_STATUSES.includes(o.status)).length, copies: [...books.values()].reduce((a, b) => a + b, 0),
    byStatus: order.map((s) => ({ status: s, count: status.get(s) ?? 0 })),
    topBooks: [...books].map(([id, copies]) => ({ id, copies })).sort((a, b) => b.copies - a.copies),
    topBundles: [...packs].map(([id, times]) => ({ id, times, title: bundles.find((b) => b.id === id)?.title ?? id })).sort((a, b) => b.times - a.times),
    daily,
  };
}
