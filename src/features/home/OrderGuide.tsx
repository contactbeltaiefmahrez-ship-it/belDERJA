import { formatPhone } from '@shared/validation';
import { whatsappLink } from '@shared/order';
import { asset, IS_DEMO_BUILD } from '@/lib/env';
import { useShop } from '@/lib/shop';
import { Nq } from '@/components/bits';
import { Link } from '@/lib/router';

export function Faq() {
  const { snap } = useShop(); const s = snap.settings; const fill = (t: string) => t.replace('{delivery}', s.delivery.text).replace('{payment}', s.payment.text);
  return <div className="faq">{snap.content.faq.map((f) => <details key={f.q}><summary><Nq />{f.q}</summary><p>{fill(f.a)}</p></details>)}</div>;
}
export function OrderGuide() {
  const { snap } = useShop(); const o = snap.content.order;
  return <section className="guide section" id="order" aria-labelledby="ord-t"><div className="wrap guide-grid"><div><h2 id="ord-t">{o.title}</h2><ol className="steps">{o.steps.map((s, i) => <li key={s.title}><span className="step-n num" aria-hidden="true">{i + 1}</span><div><h3>{s.title}</h3><p>{s.text}</p></div></li>)}</ol><Link href="/books" className="btn"><Nq />اختار كتابك</Link></div><div><h3 className="faq-t">أسئلة قبل ما تكوموندي</h3><Faq /></div></div></section>;
}
export function Contact() {
  const { snap } = useShop(); const s = snap.settings, c = snap.content.contact;
  return <section className="contact" id="contact" aria-labelledby="con-t"><img src={asset('scenes/niche.webp')} srcSet={`${asset('scenes/niche-900.webp')} 900w, ${asset('scenes/niche.webp')} 1800w`} sizes="100vw" alt="كتب belDERJA في طاقة في حيط أبيض، والضوّ داخل في شكل نقاط" loading="lazy" width={1800} height={1125} />
    <div className="wrap"><div className="contact-card stack"><h2 id="con-t">{c.title}</h2><p className="lead">{c.text}</p><a className="btn" href={whatsappLink(s.whatsapp, s.whatsappMessage)} target="_blank" rel="noopener"><Nq />ابعث على واتساب</a><p className="num contact-n"><bdi className="ltr">+216 {formatPhone(s.whatsapp)}</bdi></p>
      {s.email ? <a href={`mailto:${s.email}`} className="ltr">{s.email}</a> : IS_DEMO_BUILD && <p className="hint">الإيميل مازال ما تأكّدش: يظهر هوني كي تحطّو في لوحة الإدارة.</p>}</div></div></section>;
}
