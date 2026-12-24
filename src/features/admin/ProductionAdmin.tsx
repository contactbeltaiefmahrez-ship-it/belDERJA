import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ApiError, HttpAdminApi, session } from '@/lib/api';
import { asset } from '@/lib/env';
import { useMeta } from '@/lib/hooks';
import { Link } from '@/lib/router';
import { Loader, Nq } from '@/components/bits';
import { AdminProvider, Text } from './core';
import { AdminShell } from './AdminShell';

/** The real dashboard. The page itself holds no data: everything comes from the server after login. */
export default function ProductionAdmin({ params }: { params: { tab?: string; id?: string } }) {
  useMeta('الإدارة | belDERJA', undefined, true); const api = useMemo(() => new HttpAdminApi(), []); const [me, set] = useState<string | null | undefined>(undefined); useEffect(() => { session.me().then((s) => set(s?.user ?? null), () => set(null)); }, []);
  if (me === undefined) return <div className="page-load"><Loader /></div>; if (!me) return <Login onDone={set} />;
  return <AdminProvider api={api} base="/admin" onExpired={() => set(null)}><AdminShell tab={params.tab} id={params.id} tools={<><p className="small">داخل بـ <bdi>{me}</bdi></p><Link href="/demo/admin" className="small">جرّب بلا خوف في نسخة العرض</Link><button type="button" className="link" onClick={() => void session.logout().finally(() => set(null))}>اخرج</button></>} /></AdminProvider>;
}
function Login({ onDone }: { onDone: (u: string) => void }) {
  const [user, setUser] = useState(''); const [pw, setPw] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const go = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setMsg(''); try { onDone((await session.login(user.trim(), pw)).user); } catch (x) { setMsg(x instanceof ApiError ? x.message : 'ما نجّمناش ندخلو.'); setPw(''); } finally { setBusy(false); } };
  return <main className="login"><form onSubmit={go} className="stack"><img src={asset('brand/logo.svg')} alt="belDERJA" width={220} height={69} /><h1 className="h-m">لوحة الإدارة</h1><Text label="اسم المستعمل" ltr value={user} onChange={setUser} /><Text label="كلمة السرّ" ltr type="password" value={pw} onChange={setPw} />{msg && <p className="error" role="alert">{msg}</p>}<button className="btn btn-block" disabled={busy || !user || !pw}>{busy ? <Loader /> : <><Nq />ادخل</>}</button><p className="small">تحبّ تتفرّج برك؟ <Link href="/demo">نسخة العرض</Link> مفتوحة بلا كلمة سرّ، ببيانات خيالية.</p></form></main>;
}
