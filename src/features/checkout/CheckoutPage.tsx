import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { CustomerInput } from '@shared/types';
import { GOVERNORATES, GOVERNORATE_NAMES } from '@shared/locations';
import { LIMITS, validateCustomer, type FieldErrors } from '@shared/validation';
import { booksCount } from '@shared/order';
import { useMeta } from '@/lib/hooks';
import { useShop } from '@/lib/shop';
import { useGo, Link } from '@/lib/router';
import { ApiError } from '@/lib/api';
import { rememberOrder } from '@/lib/orders';
import { track } from '@/lib/analytics';
import { Shell } from '@/components/chrome';
import { Cover, Loader, Money, Nq, Qty } from '@/components/bits';
import { StepHint, Totals } from '@/components/cart';

const EMPTY: CustomerInput = { name: '', phone: '', governorate: '', delegation: '', address: '', notes: '' }; const DRAFT = 'bd:checkout-draft';
const FIELDS: (keyof CustomerInput)[] = ['name', 'phone', 'governorate', 'delegation', 'address'];
const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export default function CheckoutPage() {
  const { api, snap, lines, quote, setQty, clear, reload, book, fresh } = useShop(); const go = useGo(); useMeta('كمّل الكوموند | belDERJA', undefined, true);
  const [f, set] = useState<CustomerInput>(EMPTY); const [errors, setErrors] = useState<FieldErrors>({}); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false); const key = useRef(''); const form = useRef<HTMLFormElement>(null); const trap = useRef<HTMLInputElement>(null); const sent = useRef(false);
  useEffect(() => { key.current = newKey(); try { const d = sessionStorage.getItem(DRAFT); if (d) set({ ...EMPTY, ...JSON.parse(d) }); } catch { /* no draft */ } track('begin_checkout', { value: quote.total, items: quote.count }); }, []);
  const change = (k: keyof CustomerInput, v: string) => { const next = { ...f, [k]: v, ...(k === 'governorate' && v !== f.governorate ? { delegation: '' } : {}) }; set(next); try { sessionStorage.setItem(DRAFT, JSON.stringify(next)); } catch { /* fine */ } if (errors[k]) setErrors({ ...errors, [k]: validateCustomer(next).errors[k] }); };
  const blur = (k: keyof CustomerInput) => { if (f[k]) setErrors((e) => ({ ...e, [k]: validateCustomer(f).errors[k] })); };
  const focusFirst = (e: FieldErrors) => { const k = FIELDS.find((x) => e[x]); if (k) form.current?.querySelector<HTMLElement>(`[name=${k}]`)?.focus(); };
  const submit = async (ev: FormEvent) => {
    ev.preventDefault(); if (busy || sent.current || trap.current?.value) return; const v = validateCustomer(f); setErrors(v.errors); if (Object.keys(v.errors).length) { setMessage('فمّا خانات تستنّى التصليح.'); focusFirst(v.errors); return; }
    setBusy(true); setMessage('');
    try {
      const r = await api.placeOrder({ lines, customer: v.value, expectedTotal: quote.total, key: key.current });
      if (r.ok) { sent.current = true; rememberOrder(r.order); track('purchase', { ref: r.order.ref, value: r.order.quote.total, items: r.order.quote.count }); try { sessionStorage.removeItem(DRAFT); } catch { /* fine */ } go(`/order/${r.order.ref}`, { replace: true }); clear(); return; }
      setErrors(r.errors); setMessage(r.message); if (r.quote) { key.current = newKey(); reload(); } focusFirst(r.errors);
    } catch (e) { setMessage(e instanceof ApiError ? e.message : 'ما نجّمناش نسجّلو الكوموند. عاود بعد شوية، ولّا ابعثلنا على واتساب.'); } finally { setBusy(false); }
  };
  if (!snap.settings.checkout.open) return <Shell><div className="wrap page-pad stack"><h1 className="h-l">الكوموندات واقفة توّا</h1><p className="lead">{snap.settings.checkout.closedText}</p></div></Shell>;
  if (!lines.length) return <Shell><div className="wrap page-pad stack"><h1 className="h-l">السلّة فارغة</h1><p className="lead">اختار كتاب، ومبعد ارجع هوني.</p><p><Link href="/books" className="btn"><Nq />شوف الكتب</Link></p></div></Shell>;
  const err = (k: keyof CustomerInput) => errors[k] ? <p className="error" id={`e-${k}`}>{errors[k]}</p> : null; const aria = (k: keyof CustomerInput) => ({ 'aria-invalid': !!errors[k] || undefined, 'aria-describedby': errors[k] ? `e-${k}` : undefined });
  return <Shell><div className="wrap page-pad co"><form ref={form} onSubmit={submit} noValidate className="co-form"><h1 className="h-l">كمّل الكوموند</h1><p>بلا حساب وبلا كلمة سرّ. ناخذو كان اللي يلزم باش الكتب توصلك.</p>
      {api.demo && <p className="notice"><b>نسخة عرض:</b> الكوموند هاذي تتسجّل في المتصفّح متاعك برك، وما توصل لحتّى حد. ما تكتبش معلومات حقيقية.</p>}
      {message && <p className="notice warn" role="alert">{message}</p>}
      <div className="field"><label htmlFor="c-name">الاسم واللقب</label><input id="c-name" name="name" className="input" autoComplete="name" maxLength={LIMITS.name} value={f.name} onChange={(e) => change('name', e.target.value)} onBlur={() => blur('name')} required {...aria('name')} />{err('name')}</div>
      <div className="field"><label htmlFor="c-phone">رقم التليفون</label><div className="phone"><span className="ltr" aria-hidden="true">+216</span><input id="c-phone" name="phone" className="input ltr" type="tel" inputMode="tel" autoComplete="tel" maxLength={24} value={f.phone} onChange={(e) => change('phone', e.target.value)} onBlur={() => blur('phone')} required {...aria('phone')} /></div>{err('phone') ?? <p className="hint">نكلّموك عليه ولّا على واتساب باش نأكّدوا.</p>}</div>
      <div className="two"><div className="field"><label htmlFor="c-gov">الولاية</label><select id="c-gov" name="governorate" className="input" autoComplete="address-level1" value={f.governorate} onChange={(e) => change('governorate', e.target.value)} required {...aria('governorate')}><option value="">اختار الولاية</option>{GOVERNORATE_NAMES.map((g) => <option key={g}>{g}</option>)}</select>{err('governorate')}</div>
        <div className="field"><label htmlFor="c-del">المعتمدية</label><input id="c-del" name="delegation" className="input" list="dels" autoComplete="address-level2" maxLength={LIMITS.delegation} value={f.delegation} onChange={(e) => change('delegation', e.target.value)} onBlur={() => blur('delegation')} required {...aria('delegation')} /><datalist id="dels">{(GOVERNORATES[f.governorate] ?? []).map((d) => <option key={d} value={d} />)}</datalist>{err('delegation')}</div></div>
      <div className="field"><label htmlFor="c-addr">العنوان بالتفصيل</label><textarea id="c-addr" name="address" className="input" autoComplete="street-address" maxLength={LIMITS.address} value={f.address} onChange={(e) => change('address', e.target.value)} onBlur={() => blur('address')} required {...aria('address')} />{err('address') ?? <p className="hint">النهج، النومرو، الطابق، ولّا حاجة معروفة قريبة.</p>}</div>
      <div className="field"><label htmlFor="c-notes">ملاحظات إضافية <span className="muted">(موش لازمة)</span></label><textarea id="c-notes" name="notes" className="input" maxLength={LIMITS.notes} value={f.notes} onChange={(e) => change('notes', e.target.value)} /></div>
      <div className="trap" aria-hidden="true"><label>خلّي الخانة هاذي فارغة<input ref={trap} tabIndex={-1} autoComplete="off" name="website" /></label></div>
      <p className="small">{snap.settings.payment.text}</p>
      <button type="submit" className="btn btn-block co-send" disabled={busy || !fresh}>{busy ? <Loader label="قاعدين نسجّلو الكوموند" /> : <><Nq />أكّد الكوموند، <Money v={quote.total} /></>}</button>
      <p className="hint">كي تأكّد، تقبل نستعملو المعطيات هاذي باش نحضّروا الكوموند برك. <Link href="/privacy">شنوّة نعملو بيهم</Link></p></form>
    <aside className="co-sum" aria-labelledby="sum-t"><h2 id="sum-t" className="h-m">{booksCount(quote.count)} في الكوموند</h2><ul className="cart-lines">{quote.lines.map((l) => { const b = book(l.bookId); return b && <li key={l.bookId}><Cover book={b} sizes="72px" alt="" /><div><p className="cl-t">{l.title}</p><Qty value={l.qty} label={l.title} max={snap.settings.checkout.maxQty} onChange={(n) => setQty(l.bookId, n)} /></div><Money v={l.total} className="cl-p" /></li>; })}</ul><StepHint /><Totals checkout /></aside></div></Shell>;
}
