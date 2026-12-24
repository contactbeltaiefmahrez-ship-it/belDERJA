import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Book, Bundle, Campaign, Collection, Order, OrderStatus, PublicSnapshot, Settings, SiteContent, Testimonial } from '../shared/types.ts';
import { forgetCustomer, isClosed } from '../shared/order.ts';
import { publicSeed } from '../shared/seed/store.ts';

type Kind = 'book' | 'collection' | 'bundle' | 'campaign' | 'testimonial';
/** SQLite storage. Small, transactional, and one file to back up. */
export class Store {
  readonly db: DatabaseSync; version = 0;
  constructor(file: string) {
    if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec(`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;
      CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, json TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS docs (kind TEXT NOT NULL, id TEXT NOT NULL, json TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (kind, id));
      CREATE TABLE IF NOT EXISTS orders (ref TEXT PRIMARY KEY, created_at TEXT NOT NULL, status TEXT NOT NULL, phone TEXT NOT NULL, json TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS orders_created ON orders (created_at DESC);
      CREATE TABLE IF NOT EXISTS idempotency (key TEXT PRIMARY KEY, ref TEXT NOT NULL REFERENCES orders(ref) ON DELETE CASCADE, created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS media (hash TEXT PRIMARY KEY, type TEXT NOT NULL, bytes BLOB NOT NULL);
      CREATE TABLE IF NOT EXISTS users (name TEXT PRIMARY KEY, hash TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES users(name) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY, at TEXT NOT NULL, user TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL);`);
    if (!this.db.prepare('SELECT 1 FROM kv WHERE key = ?').get('settings')) this.seed();
  }
  private seed() {
    const s = publicSeed(Date.now());
    this.tx(() => { for (const b of s.books) this.put('book', b); for (const c of s.collections) this.put('collection', c); for (const b of s.bundles) this.put('bundle', b); for (const c of s.campaigns) this.put('campaign', c); this.setKv('content', s.content); this.setKv('settings', s.settings); });
  }
  tx<T>(f: () => T): T { this.db.exec('BEGIN IMMEDIATE'); try { const r = f(); this.db.exec('COMMIT'); return r; } catch (e) { this.db.exec('ROLLBACK'); throw e; } }
  private kv<T>(key: string) { return JSON.parse((this.db.prepare('SELECT json FROM kv WHERE key = ?').get(key) as { json: string }).json) as T; }
  setKv(key: 'content' | 'settings', v: SiteContent | Settings) { this.db.prepare('INSERT INTO kv VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at').run(key, JSON.stringify(v), new Date().toISOString()); this.version++; }
  list<T>(kind: Kind) { return (this.db.prepare('SELECT json FROM docs WHERE kind = ? ORDER BY rowid').all(kind) as { json: string }[]).map((r) => JSON.parse(r.json) as T); }
  has(kind: Kind, id: string) { return !!this.db.prepare('SELECT 1 FROM docs WHERE kind = ? AND id = ?').get(kind, id); }
  put<T extends { id: string }>(kind: Kind, d: T) { this.db.prepare('INSERT INTO docs VALUES (?, ?, ?, ?) ON CONFLICT(kind, id) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at').run(kind, d.id, JSON.stringify(d), new Date().toISOString()); this.version++; }
  remove(kind: Kind, id: string) { const r = this.db.prepare('DELETE FROM docs WHERE kind = ? AND id = ?').run(kind, id); this.version++; return Number(r.changes) > 0; }

  /** Everything, for the dashboard. */
  full(now = Date.now()): PublicSnapshot { return { books: this.list<Book>('book'), collections: this.list<Collection>('collection'), bundles: this.list<Bundle>('bundle'), campaigns: this.list<Campaign>('campaign'), testimonials: this.list<Testimonial>('testimonial'), content: this.kv<SiteContent>('content'), settings: this.kv<Settings>('settings'), serverTime: now }; }
  /** What visitors may see: no drafts, no paused campaigns, no hidden books, only approved and genuine reviews. */
  public(now = Date.now()): PublicSnapshot { const s = this.full(now); return { ...s, books: s.books.filter((b) => b.visible), bundles: s.bundles.filter((b) => b.active), campaigns: s.campaigns.filter((c) => c.status === 'active'), testimonials: s.testimonials.filter((t) => t.status === 'approved' && !t.demo) }; }

  addOrder(o: Order, key: string) { this.tx(() => { this.db.prepare('INSERT INTO orders VALUES (?, ?, ?, ?, ?)').run(o.ref, o.createdAt, o.status, o.customer.phone, JSON.stringify(o)); if (key) this.db.prepare('INSERT INTO idempotency VALUES (?, ?, ?)').run(key, o.ref, o.createdAt); }); }
  orderByKey(key: string): Order | null { const r = this.db.prepare('SELECT o.json FROM idempotency i JOIN orders o ON o.ref = i.ref WHERE i.key = ?').get(key) as { json: string } | undefined; return r ? JSON.parse(r.json) : null; }
  order(ref: string): Order | null { const r = this.db.prepare('SELECT json FROM orders WHERE ref = ?').get(ref) as { json: string } | undefined; return r ? JSON.parse(r.json) : null; }
  orders(limit = 5000): Order[] { return (this.db.prepare('SELECT json FROM orders ORDER BY created_at DESC LIMIT ?').all(limit) as { json: string }[]).map((r) => JSON.parse(r.json)); }
  forgetCustomer(ref: string) { return this.tx(() => { const o = this.order(ref); if (!o || !isClosed(o)) return false; forgetCustomer(o); this.db.prepare("UPDATE orders SET phone = '', json = ? WHERE ref = ?").run(JSON.stringify(o), ref); return true; }); }
  updateOrder(ref: string, f: (o: Order) => void): Order | null { return this.tx(() => { const o = this.order(ref); if (!o) return null; f(o); this.db.prepare('UPDATE orders SET status = ?, json = ? WHERE ref = ?').run(o.status satisfies OrderStatus, JSON.stringify(o), ref); return o; }); }

  /** Accepts a small PNG, JPEG or WebP and returns the address it is served from. */
  saveImage(dataUrl: string): string | null {
    const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl); if (!m) return null; const b = Buffer.from(m[2], 'base64'); if (!b.length || b.length > 1_500_000) return null;
    const type = b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'png' : b[0] === 0xff && b[1] === 0xd8 ? 'jpeg' : b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' ? 'webp' : null; if (type !== m[1]) return null;
    const hash = createHash('sha256').update(b).digest('hex').slice(0, 32); this.db.prepare('INSERT OR IGNORE INTO media VALUES (?, ?, ?)').run(hash, `image/${type}`, b); return `/media/${hash}`;
  }
  media(hash: string) { return this.db.prepare('SELECT type, bytes FROM media WHERE hash = ?').get(hash) as { type: string; bytes: Uint8Array } | undefined; }
  log(user: string, action: string, target: string) { this.db.prepare('INSERT INTO audit (at, user, action, target) VALUES (?, ?, ?, ?)').run(new Date().toISOString(), user, action, target.slice(0, 200)); }
}
