import { beforeEach, describe, expect, it } from 'vitest';
import { Store } from '../server/db.ts';
import { createApp } from '../server/app.ts';
import { readConfig } from '../server/config.ts';
import type { AdminData } from '../src/lib/api.ts';
import type { Order, PublicSnapshot } from '../shared/types.ts';

const ORIGIN = 'http://shop.test'; const RUN = Date.parse('2026-12-23T12:00:00+01:00'), GAP = Date.parse('2026-12-25T12:00:00+01:00');
const customer = { name: 'سلمى بن عمر', phone: '20 123 456', governorate: 'أريانة', delegation: 'رواد', address: 'نهج المثال، عدد 12', notes: '' }; const three = ['projet', 'flous', 'ai'].map((bookId) => ({ bookId, qty: 1 }));
let store: Store, app: ReturnType<typeof createApp>['app'], auth: ReturnType<typeof createApp>['auth'], clock = RUN;
const req = (method: string, url: string, body?: unknown, h: Record<string, string> = {}) => app.request(ORIGIN + url, { method, headers: { origin: ORIGIN, ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...h }, body: body === undefined ? undefined : JSON.stringify(body) });
const order = (over: object = {}) => req('POST', '/api/orders', { lines: three, customer, expectedTotal: 75000, key: `key-${Math.random().toString(36).slice(2, 12)}`, ...over });
async function login() { const r = await req('POST', '/api/admin/login', { user: 'owner', password: 'long-enough-password' }); return { cookie: r.headers.get('set-cookie')!.split(';')[0] }; }
beforeEach(async () => { clock = RUN; store = new Store(':memory:'); ({ app, auth } = createApp(readConfig({ PUBLIC_ORIGIN: ORIGIN, DIST_DIR: '/nonexistent' }), store, { clock: () => clock })); await auth.setUser('owner', 'long-enough-password'); });

describe('orders', () => {
  it('stores a valid order and gives it back only with the right phone', async () => {
    const r = await order(); expect(r.status).toBe(201); const { order: o } = await r.json() as { order: Order }; expect(o.quote.total).toBe(75000); expect(o.demo).toBe(false); expect(store.orders()).toHaveLength(1);
    expect((await req('POST', '/api/orders/lookup', { ref: o.ref, phone: '20123456' })).status).toBe(200); expect((await req('POST', '/api/orders/lookup', { ref: o.ref, phone: '20123457' })).status).toBe(404);
  });
  it('never records the same submission twice', async () => { const a = await (await order({ key: 'same-key-123' })).json() as { order: Order }, b = await (await order({ key: 'same-key-123' })).json() as { order: Order }; expect(b.order.ref).toBe(a.order.ref); expect(store.orders()).toHaveLength(1); });
  it('uses its own prices and clock, whatever the browser says', async () => {
    expect((await order({ expectedTotal: 1000 })).status).toBe(422); clock = GAP; const late = await order(); expect(late.status).toBe(422); expect((await late.json() as { quote: { total: number } }).quote.total).toBe(87000); expect((await order({ expectedTotal: 87000 })).status).toBe(201);
  });
  it('rejects bad input, foreign origins and floods', async () => {
    expect((await order({ customer: { ...customer, phone: '123' } })).status).toBe(422); expect((await order({ lines: [] })).status).toBe(422); expect((await req('POST', '/api/orders', { lines: three, customer, expectedTotal: 75000, key: 'abcdefgh1' }, { origin: 'http://evil.test' })).status).toBe(403);
    expect((await app.request(ORIGIN + '/api/orders', { method: 'POST', body: '{}' })).status).toBe(403); let last = 0; for (let i = 0; i < 12; i++) last = (await order()).status; expect(last).toBe(429);
  });
  it('hides hidden books, drafts and unapproved reviews from the public', async () => {
    const h = await login(); const d = await (await req('GET', '/api/admin/data', undefined, h)).json() as AdminData; const b = d.snapshot.books[0]; expect((await req('PUT', `/api/admin/books/${b.id}`, { ...b, visible: false }, h)).status).toBe(204);
    await req('PUT', '/api/admin/campaigns/draft-1', { ...d.snapshot.campaigns[0], id: 'draft-1', status: 'draft' }, h); await req('PUT', '/api/admin/testimonials/t1', { id: 't1', name: 'قارئ', text: 'رأي يستنّى', date: '2026-12-22T10:00:00Z', bookId: null, status: 'pending', demo: false }, h);
    const s = await (await req('GET', '/api/shop')).json() as PublicSnapshot; expect(s.books).toHaveLength(9); expect(s.campaigns).toHaveLength(1); expect(s.testimonials).toHaveLength(0); expect((await order()).status).toBe(422);
  });
});

describe('administration', () => {
  it('is closed without a session', async () => { for (const [m, u] of [['GET', '/api/admin/data'], ['PUT', '/api/admin/settings'], ['DELETE', '/api/admin/bundles/b2'], ['POST', '/api/admin/orders/x/status']] as const) expect((await req(m, u, m === 'GET' ? undefined : {})).status).toBe(401); expect((await req('GET', '/api/admin/data', undefined, { cookie: 'bd_admin=forged' })).status).toBe(401); });
  it('limits password guessing and closes sessions on logout', async () => {
    for (let i = 0; i < 6; i++) expect((await req('POST', '/api/admin/login', { user: 'owner', password: 'wrong' })).status).toBe(401); expect((await req('POST', '/api/admin/login', { user: 'owner', password: 'long-enough-password' })).status).toBe(429);
  });
  it('counts visitors by the address its own proxy wrote, not by one they invent', async () => {
    ({ app } = createApp(readConfig({ PUBLIC_ORIGIN: ORIGIN, DIST_DIR: '/nonexistent', TRUST_PROXY: '1' }), store, { clock: () => clock })); const guess = async (xff: string) => (await req('POST', '/api/admin/login', { user: 'owner', password: 'wrong' }, { 'x-forwarded-for': xff })).status;
    for (let i = 0; i < 6; i++) expect(await guess(`10.0.0.${i}, 41.224.0.9`)).toBe(401); expect(await guess('10.0.0.99, 41.224.0.9')).toBe(429); expect(await guess('41.224.0.10')).toBe(401);
  });
  it('sets a strict cookie and forgets it on logout', async () => { const r = await req('POST', '/api/admin/login', { user: 'owner', password: 'long-enough-password' }); const c = r.headers.get('set-cookie')!; expect(c).toMatch(/HttpOnly/i); expect(c).toMatch(/SameSite=Strict/i); const h = { cookie: c.split(';')[0] }; expect((await req('GET', '/api/admin/data', undefined, h)).status).toBe(200); await req('POST', '/api/admin/logout', {}, h); expect((await req('GET', '/api/admin/data', undefined, h)).status).toBe(401); });
  it('edits prices, bundles and campaigns that the shop then applies', async () => {
    const h = await login(); const d = (await (await req('GET', '/api/admin/data', undefined, h)).json() as AdminData).snapshot; await req('PUT', '/api/admin/bundles/b3', { ...d.bundles[1], price: 70000 }, h); expect((await order({ expectedTotal: 70000 })).status).toBe(201);
    await req('PUT', '/api/admin/campaigns/c-48h', { ...d.campaigns[0], status: 'paused' }, h); expect((await order({ expectedTotal: 87000 })).status).toBe(201); await req('PUT', '/api/admin/settings', { ...d.settings, defaultPrice: 30000 }, h); expect((await order({ expectedTotal: 90000 })).status).toBe(201);
    await req('PUT', '/api/admin/campaigns/c-48h', d.campaigns[0], h); expect((await req('DELETE', '/api/admin/bundles/b3', undefined, h)).status).toBe(204); expect(store.full().campaigns[0].bundleIds).not.toContain('b3');
  });
  it('walks an order through valid statuses only', async () => { const h = await login(); const ref = (await (await order()).json() as { order: Order }).order.ref; expect((await req('POST', `/api/admin/orders/${ref}/status`, { status: 'delivered', note: '' }, h)).status).toBe(409); for (const status of ['confirmed', 'preparing', 'shipped', 'delivered']) expect((await req('POST', `/api/admin/orders/${ref}/status`, { status, note: '' }, h)).status).toBe(204); expect(store.order(ref)!.history).toHaveLength(5); });
  it('erases a customer on request, once the order is closed, and keeps the figures', async () => {
    const h = await login(); const ref = (await (await order()).json() as { order: Order }).order.ref; const go = async (u: string, b: unknown = {}) => (await req('POST', `/api/admin/orders/${ref}/${u}`, b, h)).status;
    expect(await go('forget')).toBe(409); expect(await go('status', { status: 'cancelled', note: '' })).toBe(204); expect((await req('POST', `/api/admin/orders/${ref}/forget`, {})).status).toBe(401); expect(await go('forget')).toBe(204);
    const o = store.order(ref)!; expect(JSON.stringify(o)).not.toContain('سلمى'); expect(JSON.stringify(o)).not.toContain('20123456'); expect(o.quote.total).toBe(75000); expect(o.customer.governorate).toBe('أريانة'); expect((await req('POST', '/api/orders/lookup', { ref, phone: '20123456' })).status).toBe(404);
    expect(store.db.prepare('SELECT phone FROM orders WHERE ref = ?').get(ref)).toEqual({ phone: '' });
  });
  it('refuses invalid content, demo reviews and disguised files', async () => {
    const h = await login(); const d = (await (await req('GET', '/api/admin/data', undefined, h)).json() as AdminData).snapshot; expect((await req('PUT', '/api/admin/settings', { ...d.settings, whatsapp: '123' }, h)).status).toBe(422); expect((await req('PUT', '/api/admin/testimonials/t1', { id: 't1', name: 'قارئ', text: 'رأي مزيّف', date: '2026-12-22T10:00:00Z', bookId: null, status: 'approved', demo: true }, h)).status).toBe(422);
    const b = d.books[0]; expect((await req('PUT', `/api/admin/books/${b.id}`, { ...b, coverOverride: 'data:image/png;base64,' + Buffer.from('<svg onload=alert(1)>').toString('base64') }, h)).status).toBe(422); expect((await req('PUT', `/api/admin/books/${b.id}`, { ...b, coverOverride: 'https://evil.test/x.png' }, h)).status).toBe(422);
    const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='; expect((await req('PUT', `/api/admin/books/${b.id}`, { ...b, coverOverride: `data:image/png;base64,${png}` }, h)).status).toBe(204); const url = store.full().books.find((x) => x.id === b.id)!.coverOverride!; expect(url).toMatch(/^\/media\/[0-9a-f]{32}$/); expect((await req('GET', url)).headers.get('content-type')).toBe('image/png');
  });
});
