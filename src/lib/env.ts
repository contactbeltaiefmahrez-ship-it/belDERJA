/** Demo build: the whole site runs in the visitor's browser. Production build: the shop talks to the server; only /demo runs locally. */
export const IS_DEMO_BUILD: boolean = __DEMO__;
/** The demo can be opened from any folder, so its files are addressed relative to the page. */
export const asset = (path: string) => (IS_DEMO_BUILD ? './' : import.meta.env.BASE_URL) + path.replace(/^\//, '');
export const canUseDom = typeof window !== 'undefined';
export const prefersReducedMotion = () => canUseDom && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = () => canUseDom && matchMedia('(hover: hover) and (pointer: fine)').matches;

/** localStorage that never throws (private windows, sandboxed previews) and falls back to memory. */
const memory = new Map<string, string>();
export const storage = {
  get<T>(key: string): T | null { try { const v = localStorage.getItem(key) ?? memory.get(key) ?? null; return v === null ? null : JSON.parse(v) as T; } catch { const v = memory.get(key); return v ? JSON.parse(v) as T : null; } },
  set(key: string, value: unknown) { const v = JSON.stringify(value); memory.set(key, v); try { localStorage.setItem(key, v); return true; } catch { return false; } },
  remove(key: string) { memory.delete(key); try { localStorage.removeItem(key); } catch { /* nothing stored */ } },
};
