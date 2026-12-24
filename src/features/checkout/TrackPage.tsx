import { useState, type FormEvent } from 'react';
import type { Order } from '@shared/types';
import { normalizePhone } from '@shared/validation';
import { useMeta } from '@/lib/hooks';
import { PAGE_META } from '@/lib/seo';
import { useShop } from '@/lib/shop';
import { ApiError } from '@/lib/api';
import { Shell } from '@/components/chrome';
import { Loader, Nq } from '@/components/bits';
import { OrderDetails, Timeline } from './OrderPage';

export default function TrackPage() {
  const { api, snap } = useShop(); const m = PAGE_META['/track'](snap); useMeta(m.title, m.description); const [ref, setRef] = useState(''); const [phone, setPhone] = useState(''); const [o, set] = useState<Order | null>(null); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => { e.preventDefault(); set(null); if (!ref.trim() || !normalizePhone(phone)) { setMsg('اكتب المرجع كيما جاك (BD-…)، ورقم تليفون من 8 أرقام.'); return; } setBusy(true); setMsg(''); try { const r = await api.getOrder(ref.trim().toUpperCase(), phone); if (r) set(r); else setMsg('ما لقيناش كوموند بالمرجع والرقم هاذوما. ثبّت فيهم.'); } catch (x) { setMsg(x instanceof ApiError ? x.message : 'صار مشكل. عاود بعد شوية.'); } finally { setBusy(false); } };
  return <Shell><div className="wrap page-pad"><h1 className="h-l">تتبّع كوموند</h1><form className="track" onSubmit={submit} noValidate><div className="field"><label htmlFor="t-ref">مرجع الكوموند</label><input id="t-ref" className="input ltr" placeholder="BD-261222-XXXXX" value={ref} onChange={(e) => setRef(e.target.value)} autoComplete="off" /></div><div className="field"><label htmlFor="t-ph">رقم التليفون</label><input id="t-ph" className="input ltr" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" /></div><button className="btn" disabled={busy}>{busy ? <Loader /> : <><Nq />شوف وين وصلت</>}</button></form>
    {msg && <p className="notice warn" role="alert">{msg}</p>}{o && <div className="track-r"><Timeline order={o} /><OrderDetails order={o} /></div>}</div></Shell>;
}
