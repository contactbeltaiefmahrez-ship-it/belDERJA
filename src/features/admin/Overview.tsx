import { useMemo, useState } from 'react';
import { overview } from '@shared/stats';
import { STATUS, booksCount } from '@shared/order';
import { campaignState } from '@shared/campaigns';
import { formatAmount, formatMoney } from '@shared/money';
import { Link } from '@/lib/router';
import { formatDate } from '@/lib/hooks';
import { useAdmin } from './core';
import { PHASE } from './Campaigns';

/** Orders per day: one series, time runs right to left like the page, exact values on hover, focus and in the table. */
function Daily({ data }: { data: { day: string; orders: number; revenue: number }[] }) {
  const [at, set] = useState<number | null>(null); const [table, setTable] = useState(false); const max = Math.max(4, ...data.map((d) => d.orders)); const top = Math.ceil(max / 2) * 2; const label = (d: string) => formatDate(`${d}T11:00:00Z`, 'short'); const cur = at === null ? null : data[at];
  return <section className="panel"><div className="panel-h"><h2>الكوموندات، آخر {data.length} يوم</h2><button type="button" className="link small" aria-pressed={table} onClick={() => setTable(!table)}>{table ? 'شوف الرسم' : 'شوف الجدول'}</button></div>
    {table ? <div className="tbl-wrap"><table className="tbl"><thead><tr><th>النهار</th><th>الكوموندات</th><th>المبيعات</th></tr></thead><tbody>{[...data].reverse().map((d) => <tr key={d.day}><td>{label(d.day)}</td><td className="num">{d.orders}</td><td className="num">{formatMoney(d.revenue)}</td></tr>)}</tbody></table></div>
      : <div className="bars" onPointerLeave={() => set(null)}><div className="bars-y" aria-hidden="true">{[top, top / 2, 0].map((v) => <span key={v} className="num">{v}</span>)}</div><div className="bars-p">{data.map((d, i) => <button type="button" key={d.day} className="bar" onPointerEnter={() => set(i)} onFocus={() => set(i)} onBlur={() => set(null)} aria-label={`${label(d.day)}: ${d.orders} كوموند، ${formatMoney(d.revenue)}`}><i style={{ height: `${d.orders / top * 100}%` }} data-on={at === i} /></button>)}{cur && at !== null && <p className="bar-tip" style={{ right: `${(at + .5) / data.length * 100}%` }}><b className="num">{cur.orders}</b> كوموند<br /><span className="num">{formatMoney(cur.revenue)}</span><br /><span className="muted">{label(cur.day)}</span></p>}</div><div className="bars-x" aria-hidden="true"><span>{label(data[0].day)}</span><span>{label(data[Math.floor(data.length / 2)].day)}</span><span>{label(data[data.length - 1].day)}</span></div></div>}</section>;
}
const Rank = ({ rows, unit }: { rows: { label: string; value: number }[]; unit: string }) => { const max = Math.max(1, ...rows.map((r) => r.value)); return <ul className="rank">{rows.map((r) => <li key={r.label}><span>{r.label}</span><i aria-hidden="true"><b style={{ width: `${r.value / max * 100}%` }} /></i><span className="num">{r.value}<span className="sr"> {unit}</span></span></li>)}</ul>; };

export function Overview() {
  const { orders, snapshot: s, now, base, api } = useAdmin(); const o = useMemo(() => overview(orders, s.bundles, now), [orders, s.bundles, now]); const title = (id: string) => s.books.find((b) => b.id === id)?.title ?? id; const live = s.campaigns.map((c) => ({ c, st: campaignState(c, now) })).filter((x) => x.st.phase !== 'draft' && x.st.phase !== 'ended');
  return <><div className="ad-title"><h1>الملخّص</h1>{api.demo && <p>الأرقام هاذي مولّدة للعرض، موش مبيعات حقيقية.</p>}</div>
    <dl className="kpis"><div><dt>كوموندات</dt><dd className="num">{o.orders}</dd></div><div><dt>المبيعات</dt><dd className="num">{formatAmount(o.revenue)} <small>DT</small></dd></div><div><dt>معدّل الكوموند</dt><dd className="num">{formatAmount(Math.round(o.average / 100) * 100)} <small>DT</small></dd></div><div className={o.pending ? 'is-hot' : ''}><dt>تستنّى التأكيد</dt><dd><span className="num">{o.pending}</span> <Link href={`${base}/orders`}>شوفهم</Link></dd></div></dl><p className="hint">المبيعات ما تحسبش الكوموندات الملغية واللي رجعت، ولا التوصيل إذا ما تحدّدش.</p>
    <div className="ad-grid"><Daily data={o.daily} />
      <section className="panel"><h2>حالة الكوموندات</h2><Rank unit="كوموند" rows={o.byStatus.map((x) => ({ label: STATUS[x.status].label, value: x.count }))} /></section>
      <section className="panel"><h2>أكثر كتب تتباع</h2>{o.topBooks.length ? <Rank unit="نسخة" rows={o.topBooks.slice(0, 6).map((x) => ({ label: title(x.id), value: x.copies }))} /> : <p className="muted">مازال ما تباع شي.</p>}</section>
      <section className="panel"><h2>أكثر باقات</h2>{o.topBundles.length ? <Rank unit="مرّة" rows={o.topBundles.map((x) => ({ label: x.title, value: x.times }))} /> : <p className="muted">حتّى باقة مازالت ما تباعت.</p>}<h2 className="mt">الحملات</h2><ul className="mini">{live.map(({ c, st }) => <li key={c.id}><Link href={`${base}/campaigns/${c.id}`}>{c.name}</Link><span className={`tag ph-${st.phase}`}>{PHASE[st.phase]}</span><span className="small muted">{st.phase === 'running' ? `توفى ${formatDate(st.end, 'full')}` : st.next ? `تبدا ${formatDate(st.next, 'full')}` : ''}</span></li>)}</ul></section></div>
    <section className="panel"><div className="panel-h"><h2>آخر الكوموندات</h2><Link href={`${base}/orders`} className="link small">الكل</Link></div><div className="tbl-wrap"><table className="tbl"><thead><tr><th>المرجع</th><th>الحريف</th><th>الكتب</th><th>المجموع</th><th>الحالة</th></tr></thead><tbody>{orders.slice(0, 6).map((x) => <tr key={x.ref}><td><Link href={`${base}/orders/${x.ref}`}><bdi className="ltr">{x.ref}</bdi></Link></td><td>{x.customer.name}</td><td>{booksCount(x.quote.count)}</td><td className="num">{formatMoney(x.quote.total)}</td><td><span className={`tag s-${x.status}`}>{STATUS[x.status].label}</span></td></tr>)}</tbody></table></div></section></>;
}
