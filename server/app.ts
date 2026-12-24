import { createHmac, randomInt } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { secureHeaders } from 'hono/secure-headers';
import { compress } from 'hono/compress';
import { getConnInfo } from '@hono/node-server/conninfo';
import { serveStatic } from '@hono/node-server/serve-static';
import type { ZodType } from 'zod';
import type { Book, Order } from '../shared/types.ts';
import { NEXT, buildOrder } from '../shared/order.ts';
import { normalizePhone } from '../shared/validation.ts';
import type { Config } from './config.ts';
import type { Store } from './db.ts';
import { Auth, Limiter } from './auth.ts';
import * as S from './schemas.ts';

const COOKIE = 'bd_admin'; const say = (message: string) => ({ message });
type Env = { Variables: { user: string } };
type Render = (path: string, snapshot: unknown, origin: string) => Promise<{ html: string; head: string; status: number }>;

export function createApp(cfg: Config, store: Store, opt: { render?: Render; clock?: () => number } = {}) {
  const app = new Hono<Env>(); const auth = new Auth(store, cfg.sessionHours); const now = opt.clock ?? Date.now;
  const limits = { order: new Limiter(10, 600_000), lookup: new Limiter(20, 600_000), login: new Limiter(6, 900_000) };
  // The visitor's address decides the rate limits. Only the entries written by our own proxies count: the rest can be forged.
  let warned = false; const ip = (c: Context) => {
    const chain = c.req.header('x-forwarded-for')?.split(',').map((x) => x.trim()).filter(Boolean) ?? []; if (cfg.proxies && chain.length) return chain[Math.max(0, chain.length - cfg.proxies)];
    if (chain.length && !warned) { warned = true; console.warn('Requests arrive through a proxy, but TRUST_PROXY is not set: all visitors share one rate limit.'); }
    try { return getConnInfo(c).remote.address ?? 'local'; } catch { return 'local'; }
  };
  const originOf = (c: Context) => cfg.origin || new URL(c.req.url).origin;
  const parse = async <T>(c: Context, schema: ZodType<T>): Promise<T | Response> => { let j: unknown; try { j = await c.req.json(); } catch { return c.json(say('المعطيات موش مقروية.'), 400); } const r = schema.safeParse(j); return r.success ? r.data : c.json({ ...say('فمّا معلومة موش صحيحة.'), fields: r.error.issues.slice(0, 5).map((i) => i.path.join('.')) }, 422); };

  app.use(secureHeaders({
    contentSecurityPolicy: { defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"], imgSrc: ["'self'", 'data:', 'blob:'], fontSrc: ["'self'"], connectSrc: ["'self'"], workerSrc: ["'self'", 'blob:'], objectSrc: ["'none'"], baseUri: ["'none'"], formAction: ["'self'"], frameAncestors: ["'none'"] },
    referrerPolicy: 'strict-origin-when-cross-origin', xFrameOptions: 'DENY', strictTransportSecurity: cfg.secure ? 'max-age=31536000; includeSubDomains' : false, permissionsPolicy: { camera: [], microphone: [], geolocation: [], payment: [] }, crossOriginResourcePolicy: 'same-site',
  }));
  app.use(compress());
  app.onError((e, c) => { console.error(new Date().toISOString(), c.req.method, c.req.path, e); return c.json(say('صار مشكل في السيرفر. عاود بعد شوية.'), 500); });
  app.get('/healthz', (c) => c.json({ ok: true, orders: Number((store.db.prepare('SELECT COUNT(*) n FROM orders').get() as { n: number }).n >= 0) }));

  /* ------------------------------------------------------------------ public API */
  app.use('/api/*', async (c, next) => { c.header('Cache-Control', 'no-store'); if (!['GET', 'HEAD'].includes(c.req.method)) { const o = c.req.header('origin'); if (!o || o !== originOf(c)) return c.json(say('الطلب هذا ما جاش من الموقع.'), 403); } await next(); });
  app.use('/api/admin/books/*', bodyLimit({ maxSize: 2_300_000, onError: (c) => c.json(say('الصورة ثقيلة برشا.'), 413) }));
  app.use('/api/*', async (c, next) => c.req.path.startsWith('/api/admin/books/') ? next() : bodyLimit({ maxSize: 262_144, onError: (x) => x.json(say('المعطيات ثقيلة برشا.'), 413) })(c, next));

  app.get('/api/shop', (c) => c.json(store.public(now())));
  app.post('/api/orders', async (c) => {
    if (!limits.order.take(ip(c))) return c.json(say('برشا محاولات. استنّى شوية، ولّا ابعثلنا على واتساب.'), 429);
    const d = await parse(c, S.placeOrder); if (d instanceof Response) return d;
    const again = store.orderByKey(d.key); if (again) return c.json({ ok: true, order: publicOrder(again) });
    for (let i = 0; i < 5; i++) {
      const r = buildOrder(d, store.public(now()), now(), () => randomInt(0, 2 ** 32) / 2 ** 32, false); if (!r.ok) return c.json(r, 422);
      if (store.order(r.order.ref)) continue; store.addOrder(r.order, d.key); notify(r.order); return c.json({ ok: true, order: publicOrder(r.order) }, 201);
    }
    throw new Error('could not allocate an order reference');
  });
  app.post('/api/orders/lookup', async (c) => {
    if (!limits.lookup.take(ip(c))) return c.json(say('برشا محاولات. استنّى شوية.'), 429);
    const d = await parse(c, S.lookup); if (d instanceof Response) return d; const o = store.order(d.ref.trim().toUpperCase()); return o && o.customer.phone === normalizePhone(d.phone) ? c.json(publicOrder(o)) : c.json(say('ما لقيناش الكوموند.'), 404);
  });

  /* ------------------------------------------------------------------ administration: every route below needs a session */
  app.get('/api/admin/session', (c) => { const user = auth.user(getCookie(c, COOKIE)); return c.json(user ? { user } : null); });
  app.post('/api/admin/login', async (c) => {
    const d = await parse(c, S.login); if (d instanceof Response) return d; const key = ip(c); if (!limits.login.take(key)) return c.json(say('برشا محاولات غالطة. عاود بعد ربع ساعة.'), 429);
    const token = await auth.login(d.user.trim(), d.password); if (!token) return c.json(say('الاسم ولّا كلمة السرّ غالطين.'), 401); limits.login.clear(key); store.log(d.user.trim(), 'login', '');
    setCookie(c, COOKIE, token, { httpOnly: true, sameSite: 'Strict', secure: cfg.secure, path: '/api/admin', maxAge: cfg.sessionHours * 3600 }); return c.json({ user: d.user.trim() });
  });
  app.post('/api/admin/logout', (c) => { auth.logout(getCookie(c, COOKIE)); deleteCookie(c, COOKIE, { path: '/api/admin' }); return c.body(null, 204); });
  app.use('/api/admin/*', async (c, next) => { const u = auth.user(getCookie(c, COOKIE)); if (!u) return c.json(say('لازمك تدخل من جديد.'), 401); c.set('user', u); await next(); });
  app.get('/api/admin/data', (c) => c.json({ snapshot: store.full(now()), orders: store.orders() }));

  const put = (route: string, kind: 'collection' | 'bundle' | 'campaign' | 'testimonial', schema: ZodType<{ id: string }>) => {
    app.put(`/api/admin/${route}/:id`, async (c) => { const d = await parse(c, schema); if (d instanceof Response) return d; if (d.id !== c.req.param('id')) return c.json(say('المعرّف موش متطابق.'), 422); if (kind === 'collection' && !store.has(kind, d.id)) return c.json(say('السلسلة هاذي ما توجدش.'), 404); store.put(kind, kind === 'campaign' ? { ...d, updatedAt: new Date(now()).toISOString() } as { id: string } : d); store.log(c.get('user'), `save ${kind}`, d.id); return c.body(null, 204); });
    if (kind !== 'collection') app.delete(`/api/admin/${route}/:id`, (c) => { const id = c.req.param('id'); if (!store.remove(kind, id)) return c.json(say('ما لقيناهاش.'), 404); if (kind === 'bundle') for (const k of store.full().campaigns) if (k.bundleIds.includes(id)) store.put('campaign', { ...k, bundleIds: k.bundleIds.filter((x) => x !== id) }); store.log(c.get('user'), `delete ${kind}`, id); return c.body(null, 204); });
  };
  put('collections', 'collection', S.collection); put('bundles', 'bundle', S.bundle); put('campaigns', 'campaign', S.campaign as ZodType<{ id: string }>); put('testimonials', 'testimonial', S.testimonial);
  app.put('/api/admin/books/:id', async (c) => {
    const d = await parse(c, S.book); if (d instanceof Response) return d; if (d.id !== c.req.param('id') || !store.has('book', d.id)) return c.json(say('الكتاب هذا ما يوجدش.'), 404); const b = d as Book;
    if (b.coverOverride?.startsWith('data:')) { const url = store.saveImage(b.coverOverride); if (!url) return c.json(say('الصورة لازمها PNG، JPG ولّا WebP، وأقلّ من 1,5 ميڨا.'), 422); b.coverOverride = url; } else if (b.coverOverride && !/^\/media\/[0-9a-f]{32}$/.test(b.coverOverride)) return c.json(say('عنوان الصورة موش مقبول.'), 422);
    store.put('book', b); store.log(c.get('user'), 'save book', b.id); return c.body(null, 204);
  });
  app.put('/api/admin/content', async (c) => { const d = await parse(c, S.content); if (d instanceof Response) return d; store.setKv('content', d); store.log(c.get('user'), 'save content', ''); return c.body(null, 204); });
  app.put('/api/admin/settings', async (c) => { const d = await parse(c, S.settings); if (d instanceof Response) return d; if (d.delivery.configured && d.delivery.fee === null) return c.json(say('اكتب مصاريف التوصيل قبل ما تأكّدهم.'), 422); store.setKv('settings', d); store.log(c.get('user'), 'save settings', ''); return c.body(null, 204); });
  app.post('/api/admin/orders/:ref/status', async (c) => { const d = await parse(c, S.status); if (d instanceof Response) return d; const ref = c.req.param('ref'), cur = store.order(ref); if (!cur) return c.json(say('ما لقيناش الكوموند.'), 404); if (!NEXT[cur.status].includes(d.status)) return c.json(say('الكوموند ما تنجّمش تتعدّى للحالة هاذي.'), 409); store.updateOrder(ref, (o) => { o.status = d.status; o.history.push({ at: new Date(now()).toISOString(), status: d.status, ...(d.note ? { note: d.note } : {}) }); }); store.log(c.get('user'), `order ${d.status}`, ref); return c.body(null, 204); });
  app.post('/api/admin/orders/:ref/note', async (c) => { const d = await parse(c, S.note); if (d instanceof Response) return d; const o = store.updateOrder(c.req.param('ref'), (x) => { x.adminNote = d.note; }); if (!o) return c.json(say('ما لقيناش الكوموند.'), 404); store.log(c.get('user'), 'order note', o.ref); return c.body(null, 204); });
  app.post('/api/admin/orders/:ref/forget', (c) => { const ref = c.req.param('ref'); if (!store.order(ref)) return c.json(say('ما لقيناش الكوموند.'), 404); if (!store.forgetCustomer(ref)) return c.json(say('الكوموند مازالت مفتوحة: معطيات الحريف يلزموا باش توصل.'), 409); store.log(c.get('user'), 'forget customer', ref); return c.body(null, 204); });
  app.all('/api/*', (c) => c.json(say('العنوان هذا ما يوجدش.'), 404));

  /** The buyer never receives the brand's private note. */
  function publicOrder(o: Order): Order { return { ...o, adminNote: '' }; }
  /** Optional signed notification to a system chosen by the owner. A failure never blocks the order. */
  function notify(o: Order) { if (!cfg.webhookUrl) return; const body = JSON.stringify({ type: 'order.created', order: o }); const sig = cfg.webhookSecret ? createHmac('sha256', cfg.webhookSecret).update(body).digest('hex') : ''; fetch(cfg.webhookUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(sig ? { 'X-Belderja-Signature': sig } : {}) }, body, signal: AbortSignal.timeout(8000) }).then((r) => { if (!r.ok) console.error('order webhook answered', r.status, o.ref); }, (e) => console.error('order webhook failed', o.ref, (e as Error).message)); }

  /* ------------------------------------------------------------------ pages */
  app.get('/media/:hash', (c) => { const m = store.media(c.req.param('hash')); if (!m) return c.notFound(); return c.body(new Uint8Array(m.bytes), 200, { 'Content-Type': m.type, 'Cache-Control': 'public, max-age=31536000, immutable' }); });
  app.get('/robots.txt', (c) => c.text(`User-agent: *\nDisallow: /admin\nDisallow: /demo\nDisallow: /checkout\nDisallow: /order\nDisallow: /api\n\nSitemap: ${originOf(c)}/sitemap.xml\n`));
  app.get('/sitemap.xml', (c) => { const o = originOf(c); const s = store.public(); const urls = ['/', '/books', '/offers', ...s.books.map((b) => `/books/${b.id}`), '/privacy', ...(s.content.terms ? ['/terms'] : [])]; return c.body(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${o}${u}</loc></url>`).join('\n')}\n</urlset>\n`, 200, { 'Content-Type': 'application/xml; charset=utf-8' }); });
  const client = path.join(cfg.distDir, 'client'); const rel = path.relative(process.cwd(), client);
  if (fs.existsSync(client)) {
    app.use('/assets/*', serveStatic({ root: rel, precompressed: true, onFound: (_p, c) => { c.header('Cache-Control', 'public, max-age=31536000, immutable'); } }));
    app.use(async (c, next) => /\.[a-z0-9]{2,5}$/.test(c.req.path) ? serveStatic({ root: rel, onFound: (_p, x) => { x.header('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800'); } })(c, next) : next());
  }
  const tplFile = path.join(client, 'index.html'); const tpl = fs.existsSync(tplFile) ? fs.readFileSync(tplFile, 'utf8') : null; const cache = new Map<string, { at: string; body: string; status: 200 | 404 }>();
  app.get('*', async (c) => {
    if (/\.[a-z0-9]{2,5}$/.test(c.req.path)) return c.text('Not found', 404); if (!tpl || !opt.render) return c.text('Build the site first: npm run build', 503);
    const p = c.req.path.length > 1 ? c.req.path.replace(/\/+$/, '') : '/'; const priv = /^\/(admin|demo|checkout|order)(\/|$)/.test(p); const origin = originOf(c); const at = `${store.version}:${Math.floor(now() / 20000)}`; const key = `${origin}|${priv ? '/' + p.split('/')[1] : p}`; let hit = cache.get(key);
    if (!hit || hit.at !== at) {
      const snap = store.public(now()); const r = await opt.render(p, snap, origin); if (cache.size > 200) cache.clear();
      // private areas ship an empty shell: their data only ever travels through the API
      hit = { at, status: r.status === 404 ? 404 : 200, body: tpl.replace(/<!--head-->[\s\S]*?<!--\/head-->/, () => r.head).replace('<div id="root"><!--app--></div>', () => priv ? '<div id="root"></div>' : `<div id="root" data-path="${p.replace(/[&"<>]/g, '')}">${r.html}</div>`).replace('<!--state-->', () => `<script type="application/json" id="snapshot">${JSON.stringify(snap).replace(/</g, '\\u003c')}</script>`) }; cache.set(key, hit);
    }
    return c.html(hit.body, hit.status, { 'Cache-Control': 'no-cache' });
  });
  return { app, auth };
}
