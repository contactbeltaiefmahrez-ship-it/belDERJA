import type { Book, Bundle, Campaign, Collection, CustomerInput, CartLine, Order, OrderStatus, PublicSnapshot, Settings, SiteContent, Testimonial } from '@shared/types';
import type { PlaceResult } from '@shared/order';

export interface PlaceInput { lines: CartLine[]; customer: CustomerInput; expectedTotal: number; key: string }
/** What the shop needs. Implemented by the server (HttpApi) and by the in-browser demo (DemoApi). */
export interface ShopApi {
  readonly demo: boolean;
  snapshot(): Promise<PublicSnapshot>;
  placeOrder(input: PlaceInput): Promise<PlaceResult>;
  getOrder(ref: string, phone: string): Promise<Order | null>;
}
export interface AdminData { snapshot: PublicSnapshot; orders: Order[] }
/** What the dashboard needs. The same screens run on either implementation. */
export interface AdminApi {
  readonly demo: boolean;
  load(): Promise<AdminData>;
  saveBook(b: Book): Promise<void>;
  saveCollection(c: Collection): Promise<void>;
  saveBundle(b: Bundle): Promise<void>; deleteBundle(id: string): Promise<void>;
  saveCampaign(c: Campaign): Promise<void>; deleteCampaign(id: string): Promise<void>;
  saveTestimonial(t: Testimonial): Promise<void>; deleteTestimonial(id: string): Promise<void>;
  saveContent(c: SiteContent): Promise<void>; saveSettings(s: Settings): Promise<void>;
  setOrderStatus(ref: string, status: OrderStatus, note: string): Promise<void>; setOrderNote(ref: string, note: string): Promise<void>; forgetCustomer(ref: string): Promise<void>;
  reset?(): Promise<void>;
}
export class ApiError extends Error { constructor(message: string, public status: number) { super(message); } }

async function call<T>(method: string, url: string, body?: unknown): Promise<T> {
  let r: Response;
  try { r = await fetch(url, { method, credentials: 'same-origin', headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); }
  catch { throw new ApiError('الكونكسيون مقطوعة. ثبّت في الإنترنت وعاود.', 0); }
  const data = r.status === 204 ? null : await r.json().catch(() => null);
  if (!r.ok && !(data && 'ok' in data)) throw new ApiError(data?.message ?? 'صار مشكل في السيرفر. عاود بعد شوية.', r.status);
  return data as T;
}
const seg = encodeURIComponent;

export class HttpShopApi implements ShopApi {
  readonly demo = false;
  snapshot() { return call<PublicSnapshot>('GET', '/api/shop'); }
  placeOrder(input: PlaceInput) { return call<PlaceResult>('POST', '/api/orders', input); }
  async getOrder(ref: string, phone: string) { try { return await call<Order>('POST', '/api/orders/lookup', { ref, phone }); } catch (e) { if (e instanceof ApiError && e.status === 404) return null; throw e; } }
}
export class HttpAdminApi implements AdminApi {
  readonly demo = false;
  load() { return call<AdminData>('GET', '/api/admin/data'); }
  saveBook(b: Book) { return call<void>('PUT', `/api/admin/books/${seg(b.id)}`, b); }
  saveCollection(c: Collection) { return call<void>('PUT', `/api/admin/collections/${seg(c.id)}`, c); }
  saveBundle(b: Bundle) { return call<void>('PUT', `/api/admin/bundles/${seg(b.id)}`, b); }
  deleteBundle(id: string) { return call<void>('DELETE', `/api/admin/bundles/${seg(id)}`); }
  saveCampaign(c: Campaign) { return call<void>('PUT', `/api/admin/campaigns/${seg(c.id)}`, c); }
  deleteCampaign(id: string) { return call<void>('DELETE', `/api/admin/campaigns/${seg(id)}`); }
  saveTestimonial(t: Testimonial) { return call<void>('PUT', `/api/admin/testimonials/${seg(t.id)}`, t); }
  deleteTestimonial(id: string) { return call<void>('DELETE', `/api/admin/testimonials/${seg(id)}`); }
  saveContent(c: SiteContent) { return call<void>('PUT', '/api/admin/content', c); }
  saveSettings(s: Settings) { return call<void>('PUT', '/api/admin/settings', s); }
  setOrderStatus(ref: string, status: OrderStatus, note: string) { return call<void>('POST', `/api/admin/orders/${seg(ref)}/status`, { status, note }); }
  setOrderNote(ref: string, note: string) { return call<void>('POST', `/api/admin/orders/${seg(ref)}/note`, { note }); }
  forgetCustomer(ref: string) { return call<void>('POST', `/api/admin/orders/${seg(ref)}/forget`, {}); }
}
export const session = {
  me: () => call<{ user: string } | null>('GET', '/api/admin/session'),
  login: (user: string, password: string) => call<{ user: string }>('POST', '/api/admin/login', { user, password }),
  logout: () => call<void>('POST', '/api/admin/logout', {}),
};
