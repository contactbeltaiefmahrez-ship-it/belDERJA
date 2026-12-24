import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { formatAmount, parseMoney } from '@shared/money';
import type { Book } from '@shared/types';
import { ApiError, type AdminApi, type AdminData } from '@/lib/api';
import { asset } from '@/lib/env';

interface Admin extends AdminData { api: AdminApi; base: string; now: number; busy: boolean; act: (label: string, f: () => Promise<void>) => Promise<boolean>; reload: () => Promise<void> }
const Ctx = createContext<Admin | null>(null);
export const useAdmin = () => { const a = useContext(Ctx); if (!a) throw new Error('AdminProvider missing'); return a; };

export function AdminProvider({ api, base, children, onExpired }: { api: AdminApi; base: string; children: ReactNode; onExpired?: () => void }) {
  const [data, set] = useState<AdminData | null>(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [toast, setToast] = useState<{ text: string; bad: boolean } | null>(null); const timer = useRef(0); const [now, setNow] = useState(Date.now());
  const fail = useCallback((e: unknown) => { if (e instanceof ApiError && e.status === 401) { onExpired?.(); return 'انتهت الجلسة. ادخل من جديد.'; } return e instanceof Error ? e.message : 'صار مشكل. عاود.'; }, [onExpired]);
  const reload = useCallback(async () => { try { const d = await api.load(); set(d); setNow(d.snapshot.serverTime); setError(''); } catch (e) { setError(fail(e)); } }, [api, fail]);
  useEffect(() => { void reload(); }, [reload]); useEffect(() => { const i = setInterval(() => setNow((n) => n + 30000), 30000); return () => clearInterval(i); }, []);
  const say = (text: string, bad = false) => { setToast({ text, bad }); clearTimeout(timer.current); timer.current = window.setTimeout(() => setToast(null), bad ? 7000 : 2600); };
  const act = useCallback(async (label: string, f: () => Promise<void>) => { setBusy(true); try { await f(); await reload(); say(label); return true; } catch (e) { say(fail(e), true); return false; } finally { setBusy(false); } }, [reload, fail]);
  const value = useMemo(() => data && { ...data, api, base, now, busy, act, reload }, [data, api, base, now, busy, act, reload]);
  if (!value) return <div className="page-load">{error ? <p className="notice warn" role="alert">{error} <button type="button" className="link" onClick={() => void reload()}>عاود</button></p> : <span className="loader" role="status" aria-label="لحظة…"><i /><i /><i /></span>}</div>;
  return <Ctx.Provider value={value}>{children}<div className="toast-zone" aria-live="polite">{toast && <p className={`toast ${toast.bad ? 'is-bad' : ''}`}>{toast.text}</p>}</div></Ctx.Provider>;
}

/* ---- small form kit ---- */
let uid = 0; const useId2 = () => useMemo(() => `ad-${++uid}`, []);
export function Text({ label, value, onChange, hint, area = false, rows, ltr = false, type = 'text', placeholder, error }: { label: string; value: string; onChange: (v: string) => void; hint?: ReactNode; area?: boolean; rows?: number; ltr?: boolean; type?: string; placeholder?: string; error?: string }) {
  const id = useId2(); const p = { id, className: `input ${ltr ? 'ltr' : ''}`, value, placeholder, 'aria-invalid': !!error || undefined, 'aria-describedby': hint || error ? `${id}-h` : undefined, onChange: (e: { target: { value: string } }) => onChange(e.target.value) };
  return <div className="field"><label htmlFor={id}>{label}</label>{area ? <textarea {...p} rows={rows ?? 3} /> : <input {...p} type={type} />}{(error || hint) && <p id={`${id}-h`} className={error ? 'error' : 'hint'}>{error ?? hint}</p>}</div>;
}
/** One entry per line. */
export const Lines = ({ value, onChange, ...p }: { label: string; value: string[]; onChange: (v: string[]) => void; hint?: string; rows?: number }) => { const [t, set] = useState(value.join('\n')); return <Text {...p} area value={t} onChange={(v) => { set(v); onChange(v.split('\n').map((x) => x.trim()).filter(Boolean)); }} />; };
export function MoneyField({ label, value, onChange, hint, optional = false }: { label: string; value: number | null; onChange: (v: number | null) => void; hint?: ReactNode; optional?: boolean }) {
  const [t, set] = useState(value === null ? '' : formatAmount(value).replace(/\s/g, '')); const bad = t.trim() ? parseMoney(t) === null : !optional;
  return <Text label={label} value={t} ltr hint={hint} error={bad ? 'اكتب سوم بالدينار، كيما 29 ولّا 24.500' : undefined} onChange={(v) => { set(v); if (!v.trim() && optional) onChange(null); else { const m = parseMoney(v); if (m !== null) onChange(m); } }} />;
}
export function NumberField({ label, value, onChange, min = 0, max = 9999, hint }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; hint?: string }) { const [t, set] = useState(String(value)); const n = Number(t); const bad = !t.trim() || !Number.isInteger(n) || n < min || n > max; return <Text label={label} ltr value={t} type="text" hint={hint} error={bad ? `رقم بين ${min} و${max}` : undefined} onChange={(v) => { set(v); const k = Number(v); if (v.trim() && Number.isInteger(k) && k >= min && k <= max) onChange(k); }} />; }
export const Check = ({ label, value, onChange }: { label: ReactNode; value: boolean; onChange: (v: boolean) => void }) => <label className="check"><input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} /><span>{label}</span></label>;
export function Select<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][] }) { const id = useId2(); return <div className="field"><label htmlFor={id}>{label}</label><select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value as T)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>; }
/** Date and time in Tunis time, stored as an exact instant. */
export function DateField({ label, value, onChange, optional = false, hint }: { label: string; value: string | null; onChange: (v: string | null) => void; optional?: boolean; hint?: string }) { const local = value ? new Date(Date.parse(value) + 3600000).toISOString().slice(0, 16) : ''; return <Text label={label} type="datetime-local" ltr value={local} hint={hint ?? 'بتوقيت تونس'} error={!local && !optional ? 'اختار التاريخ والساعة' : undefined} onChange={(v) => onChange(v ? new Date(`${v}:00+01:00`).toISOString() : null)} />; }
export function BookPicker({ books, value, onChange, legend }: { books: Book[]; value: string[]; onChange: (v: string[]) => void; legend: string }) { return <fieldset className="field"><legend>{legend}</legend><div className="bp">{books.map((b) => <label key={b.id} className={value.includes(b.id) ? 'is-on' : ''}><input type="checkbox" checked={value.includes(b.id)} onChange={(e) => onChange(e.target.checked ? [...value, b.id] : value.filter((x) => x !== b.id))} /><img src={b.coverOverride ?? asset(`books/${b.id}/front-360.webp`)} alt="" width={36} height={51} loading="lazy" /><span>{b.title}</span></label>)}</div></fieldset>; }
/** Dangerous actions ask once more, in place. */
export function Confirm({ label, sure, onYes, kind = 'btn-line' }: { label: string; sure: string; onYes: () => void; kind?: string }) { const [ask, set] = useState(false); useEffect(() => { if (!ask) return; const t = setTimeout(() => set(false), 5000); return () => clearTimeout(t); }, [ask]); return <button type="button" className={`btn btn-s ${ask ? 'btn-signal' : kind}`} onClick={() => { if (ask) { set(false); onYes(); } else set(true); }}>{ask ? sure : label}</button>; }
export const newId = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export function SaveBar({ dirty, onSave, onReset, busy, label = 'سجّل التبديلات' }: { dirty: boolean; onSave: () => void; onReset: () => void; busy: boolean; label?: string }) { return <div className="save-bar" data-dirty={dirty}><button type="button" className="btn btn-s" disabled={!dirty || busy} onClick={onSave}>{label}</button><button type="button" className="link" disabled={!dirty || busy} onClick={onReset}>رجّع كيما كان</button>{dirty && <span className="small">فمّا تبديلات ما تسجّلتش.</span>}</div>; }
