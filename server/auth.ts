import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { Store } from './db.ts';

const scrypt = promisify(scryptCb) as (p: string, s: Buffer, n: number, o: { N: number; r: number; p: number; maxmem: number }) => Promise<Buffer>;
const OPT = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export async function hashPassword(pw: string) { const salt = randomBytes(16); const k = await scrypt(pw.normalize('NFKC'), salt, 32, OPT); return `scrypt$${salt.toString('base64')}$${k.toString('base64')}`; }
async function check(pw: string, stored: string) { const [, s, h] = stored.split('$'); const want = Buffer.from(h, 'base64'); const got = await scrypt(pw.normalize('NFKC'), Buffer.from(s, 'base64'), want.length, OPT); return timingSafeEqual(got, want); }
const sha = (t: string) => createHash('sha256').update(t).digest('hex');
/** Compared against when the user does not exist, so both answers take the same time. */
const DECOY = 'scrypt$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';

export class Auth {
  constructor(private store: Store, private hours: number) {}
  passwordProblem(pw: string) { return pw.length < 12 ? 'The password needs at least 12 characters.' : null; }
  async setUser(name: string, pw: string) { this.store.db.prepare('INSERT INTO users VALUES (?, ?, ?) ON CONFLICT(name) DO UPDATE SET hash = excluded.hash').run(name, await hashPassword(pw), new Date().toISOString()); this.store.db.prepare('DELETE FROM sessions WHERE user = ?').run(name); }
  async login(name: string, pw: string): Promise<string | null> {
    const u = this.store.db.prepare('SELECT hash FROM users WHERE name = ?').get(name) as { hash: string } | undefined; const ok = await check(pw, u?.hash ?? DECOY); if (!u || !ok) return null;
    const token = randomBytes(32).toString('base64url'); this.store.db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now()); this.store.db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(sha(token), name, Date.now() + this.hours * 3600000); return token;
  }
  user(token: string | undefined): string | null { if (!token) return null; const r = this.store.db.prepare('SELECT user FROM sessions WHERE token_hash = ? AND expires_at > ?').get(sha(token), Date.now()) as { user: string } | undefined; return r?.user ?? null; }
  logout(token: string | undefined) { if (token) this.store.db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token)); }
}
/** Fixed-window limiter in memory: enough for one server process. */
export class Limiter {
  private hits = new Map<string, { n: number; until: number }>();
  constructor(private max: number, private ms: number) {}
  take(key: string, now = Date.now()) { if (this.hits.size > 5000) for (const [k, v] of this.hits) if (v.until < now) this.hits.delete(k); const h = this.hits.get(key); if (!h || h.until < now) { this.hits.set(key, { n: 1, until: now + this.ms }); return true; } h.n++; return h.n <= this.max; }
  clear(key: string) { this.hits.delete(key); }
}
