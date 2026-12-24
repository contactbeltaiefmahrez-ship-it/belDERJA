import { useState } from 'react';
import { COMPARE } from '@shared/seed/store';
import { asset } from '@/lib/env';
import { useShop } from '@/lib/shop';
import { Link } from '@/lib/router';

/** The difference, shown instead of claimed: one switch turns three definitions from standard Arabic into the printed Derja. */
export function Why() {
  const { snap, book } = useShop(); const [derja, set] = useState(true);
  return <section className="why" aria-labelledby="why-t"><div className="why-img"><img src={asset('scenes/desk.webp')} srcSet={`${asset('scenes/desk-900.webp')} 900w, ${asset('scenes/desk.webp')} 1800w`} sizes="100vw" alt="كتاب Freelance من الصفر محلول على طاولة خدمة، وحذاه كتب أخرين من belDERJA وكاس تاي" loading="lazy" width={1800} height={1200} /></div>
    <div className="wrap why-grid"><div className="why-head"><h2 id="why-t">{snap.content.why.title}</h2><p className="lead">{snap.content.why.text}</p>
      <div className="switch" role="group" aria-label="لغة النصّ"><button type="button" aria-pressed={!derja} onClick={() => set(false)}>بالفصحى</button><button type="button" aria-pressed={derja} onClick={() => set(true)}>بالدارجة</button><i aria-hidden="true" data-on={derja} /></div></div>
      <dl className="defs" aria-live="polite">{COMPARE.map((x) => { const b = book(x.bookId); return <div key={x.term}><dt>{x.term}</dt><dd key={String(derja)} className={derja ? 'is-derja' : 'is-fus7a'}>{derja ? x.derja : x.fus7a}</dd><dd className="small muted">{derja ? <>من <Link href={`/books/${x.bookId}`}>{b?.title}</Link>، صفحة {x.page}</> : 'صياغة بالفصحى للمقارنة'}</dd></div>; })}</dl>
      <ul className="why-points"><li><h3>تفهم، ومبعد تعمل</h3><p>كل كتاب فيه أوراق خدمة تعمّرها بالستيلو: حسابات، قوائم وقوالب.</p></li><li><h3>أمثلة من هوني</h3><p>الدينار، الإنبوكس، الخلاص عند الاستلام، المواسم والإدارة التونسية.</p></li><li><h3>معلومة ومعاها مصدرها</h3><p>الأرقام والقوانين مؤرّخة، والمراجع في آخر الكتاب. والأمثلة الافتراضية مكتوب عليها إنها افتراضية.</p></li></ul></div>
  </section>;
}
