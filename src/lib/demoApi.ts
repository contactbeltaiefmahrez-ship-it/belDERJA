import type { Book, Bundle, Campaign, Collection, Order, OrderStatus, Settings, SiteContent, Testimonial, PublicSnapshot } from '@shared/types';
import { demoOrders, demoSnapshot } from '@shared/seed/demo';
import { buildOrder, forgetCustomer, isClosed, type PlaceResult } from '@shared/order';
import { normalizePhone } from '@shared/validation';
import type { AdminApi, AdminData, PlaceInput, ShopApi } from './api';
import { storage } from './env';

/** The demo shop: same rules as the server, but everything stays in this browser under its own key, away from production data. */
const KEY = 'bd-demo:v1';
interface DemoDb { snapshot: PublicSnapshot; orders: Order[] }
let db: DemoDb | null = null;
const listeners = new Set<() => void>();
export const onDemoChange = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

function open(): DemoDb {
  if (db) return db;
  const saved = storage.get<DemoDb>(KEY);
  db = saved?.snapshot?.books?.length ? saved : { snapshot: demoSnapshot(Date.now()), orders: demoOrders(Date.now()) };
  return db;
}
function commit() { storage.set(KEY, db); listeners.forEach((f) => f()); }
const put = <T extends { id: string }>(list: T[], item: T) => { const i = list.findIndex((x) => x.id === item.id); if (i < 0) list.push(structuredClone(item)); else list[i] = structuredClone(item); };
const later = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 60));

/** What the demo shop holds right now. */
export const demoNow = (): PublicSnapshot => ({ ...structuredClone(open().snapshot), serverTime: Date.now() });

export class DemoApi implements ShopApi, AdminApi {
  readonly demo = true;
  snapshot() { return later(demoNow()); }
  async placeOrder(input: PlaceInput): Promise<PlaceResult> {
    const d = open(); await later(null); const now = Date.now();
    const done = storage.get<Record<string, string>>(KEY + ':keys') ?? {}; const again = d.orders.find((o) => o.ref === done[input.key]);
    if (again) return { ok: true, order: structuredClone(again) };
    const r = buildOrder(input, { ...d.snapshot, serverTime: now }, now, Math.random, true);
    if (r.ok) { d.orders.unshift(r.order); storage.set(KEY + ':keys', { ...done, [input.key]: r.order.ref }); commit(); }
    return structuredClone(r);
  }
  getOrder(ref: string, phone: string) { const o = open().orders.find((x) => x.ref === ref.trim().toUpperCase()); return later(o && o.customer.phone === normalizePhone(phone) ? structuredClone(o) : null); }
  load(): Promise<AdminData> { const d = open(); return later(structuredClone({ snapshot: { ...d.snapshot, serverTime: Date.now() }, orders: d.orders })); }
  private async change(f: (d: DemoDb) => void) { f(open()); commit(); await later(null); }
  saveBook(b: Book) { return this.change((d) => put(d.snapshot.books, b)); }
  saveCollection(c: Collection) { return this.change((d) => put(d.snapshot.collections, c)); }
  saveBundle(b: Bundle) { return this.change((d) => put(d.snapshot.bundles, b)); }
  deleteBundle(id: string) { return this.change((d) => { d.snapshot.bundles = d.snapshot.bundles.filter((b) => b.id !== id); d.snapshot.campaigns.forEach((c) => { c.bundleIds = c.bundleIds.filter((x) => x !== id); }); }); }
  saveCampaign(c: Campaign) { return this.change((d) => put(d.snapshot.campaigns, { ...c, updatedAt: new Date().toISOString() })); }
  deleteCampaign(id: string) { return this.change((d) => { d.snapshot.campaigns = d.snapshot.campaigns.filter((c) => c.id !== id); }); }
  saveTestimonial(t: Testimonial) { return this.change((d) => put(d.snapshot.testimonials, { ...t, demo: true })); }
  deleteTestimonial(id: string) { return this.change((d) => { d.snapshot.testimonials = d.snapshot.testimonials.filter((t) => t.id !== id); }); }
  saveContent(c: SiteContent) { return this.change((d) => { d.snapshot.content = structuredClone(c); }); }
  saveSettings(s: Settings) { return this.change((d) => { d.snapshot.settings = structuredClone(s); }); }
  setOrderStatus(ref: string, status: OrderStatus, note: string) { return this.change((d) => { const o = d.orders.find((x) => x.ref === ref); if (o) { o.status = status; o.history.push({ at: new Date().toISOString(), status, ...(note ? { note } : {}) }); } }); }
  setOrderNote(ref: string, note: string) { return this.change((d) => { const o = d.orders.find((x) => x.ref === ref); if (o) o.adminNote = note; }); }
  forgetCustomer(ref: string) { return this.change((d) => { const o = d.orders.find((x) => x.ref === ref); if (o && isClosed(o)) forgetCustomer(o); }); }
  /** References of the orders this visitor placed in the demo shop. */
  placed(): string[] { return Object.values(storage.get<Record<string, string>>(KEY + ':keys') ?? {}); }
  async reset() { storage.remove(KEY); storage.remove(KEY + ':keys'); db = null; open(); commit(); }
}
