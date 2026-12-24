/** Fictional data for the demo spaces only. The production server never imports this file. */
import type { Campaign, Order, OrderStatus, PublicSnapshot, Testimonial } from '../types.ts';
import { publicSeed } from './store.ts';
import { quoteCart } from '../pricing.ts';
import { makeRef } from '../order.ts';

export const DEMO_REVIEW_LABEL = 'DEMO — NOT A VERIFIED CUSTOMER REVIEW';
export const DEMO_REVIEW_LABEL_TN = 'مثال تجريبي، موش رأي حريف حقيقي';

const REVIEWS: [string, string, string][] = [
  ['هالة (اسم خيالي)', 'flous', 'نصّ مثال: هوني يجي رأي القارئ كيما كتبو، بكلامو هو، على كتاب الفلوس.'],
  ['ياسين (اسم خيالي)', 'projet', 'نصّ مثال: القارئ يحكي على فصل خدم بيه، وشنوّة تبدّل في مشروعو.'],
  ['منال (اسم خيالي)', 'cuisine', 'نصّ مثال: وصفة جرّبها القارئ من الكتاب، وكيفاش طلعت.'],
];

export function demoTestimonials(now: number): Testimonial[] {
  const list: Testimonial[] = REVIEWS.map(([name, bookId, text], i) => ({ id: `t-demo-${i + 1}`, name, bookId, text, date: new Date(now - (i + 2) * 86400000).toISOString(), status: 'approved', demo: true }));
  list.push({ id: 't-demo-4', name: 'كريم (اسم خيالي)', bookId: 'freelance', text: 'نصّ مثال: رأي جديد يستنّى المراجعة قبل ما يتنشر.', date: new Date(now - 3600000).toISOString(), status: 'pending', demo: true });
  return list;
}

export const DEMO_CAMPAIGNS: Campaign[] = [
  { id: 'c-demo-ramadan', name: 'جمعة المطبخ', message: 'كتاب الطبخ بتخفيض هالجمعة.', status: 'paused', startsAt: '2027-02-05T10:00:00+01:00', durationHours: 48, recurring: false, pauseHours: 0, until: null, offer: { type: 'percent', value: 10 }, bundleIds: [], bookIds: ['cuisine'], updatedAt: '2026-12-20T10:00:00+01:00' },
  { id: 'c-demo-draft', name: 'رجوع القراية', message: 'كتاب الذكاء الاصطناعي بـ 25 DT.', status: 'draft', startsAt: '2027-09-10T09:00:00+01:00', durationHours: 48, recurring: false, pauseHours: 0, until: null, offer: { type: 'price', value: 25000 }, bundleIds: [], bookIds: ['ai'], updatedAt: '2026-12-20T10:00:00+01:00' },
];

const PEOPLE: [string, string, string, string][] = [
  ['سلمى المثالي', 'أريانة', 'رواد', 'نهج المثال، عدد 12'], ['ياسين التجريبي', 'سوسة', 'حمام سوسة', 'حيّ التجربة، عمارة ب'], ['هالة النموذج', 'صفاقس', 'ساقية الزيت', 'طريق المثال، كم 4'],
  ['كريم العيّنة', 'تونس', 'باردو', 'نهج العيّنة، عدد 7'], ['إيناس المثالي', 'نابل', 'الحمامات', 'شارع التجربة، عدد 31'], ['وليد النموذج', 'المنستير', 'قصر هلال', 'حيّ المثال'],
  ['منال التجريبي', 'القيروان', 'القيروان الشمالية', 'نهج النموذج، عدد 3'], ['سامي العيّنة', 'بنزرت', 'رأس الجبل', 'حيّ العيّنة، عدد 18'], ['أميرة المثالي', 'قابس', 'قابس المدينة', 'شارع المثال، عدد 9'],
];
const CARTS: string[][] = [['projet'], ['flous', 'projet'], ['projet', 'marketing', 'ecommerce'], ['ai'], ['cuisine', 'cuisine'], ['projet', 'flous', 'ai', 'marketing', 'tawasol'], ['gym'], ['contenu', 'freelance', 'marketing'], ['flous'], ['tawasol', 'ai', 'flous'], ['cuisine', 'gym'],
  ['projet', 'marketing', 'ecommerce', 'flous', 'ai', 'cuisine', 'gym', 'contenu', 'freelance', 'tawasol'], ['freelance'], ['projet', 'ecommerce', 'contenu', 'freelance', 'marketing', 'flous']];

/** A small seeded generator, so every visitor starts from the same fictional shop. */
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function demoOrders(now: number, count = 34): Order[] {
  const R = rng(20261222); const base = publicSeed(now); const out: Order[] = [];
  const always = { ...base, bundles: base.bundles.map((b) => ({ ...b, availability: 'always' as const })) };
  for (let i = 0; i < count; i++) {
    const age = (i * 0.43 + R() * 0.35) * 86400000; const at = now - 40 * 60000 - age;
    const ids = CARTS[Math.floor(R() * CARTS.length)]; const qty = new Map<string, number>(); ids.forEach((id) => qty.set(id, (qty.get(id) ?? 0) + 1));
    const p = PEOPLE[Math.floor(R() * PEOPLE.length)];
    const quote = quoteCart([...qty].map(([bookId, q]) => ({ bookId, qty: q })), { ...(R() < .72 ? always : { ...always, bundles: [] }), now: at });
    const days = age / 86400000; const r = R();
    const path: OrderStatus[] = days < .9 ? ['new'] : days < 1.8 ? ['new', 'confirmed'] : days < 3 ? ['new', 'confirmed', 'preparing'] : days < 5 ? ['new', 'confirmed', 'preparing', 'shipped']
      : r < .08 ? ['new', 'cancelled'] : r < .15 ? ['new', 'confirmed', 'preparing', 'shipped', 'returned'] : ['new', 'confirmed', 'preparing', 'shipped', 'delivered'];
    out.push({
      ref: makeRef(at, R), createdAt: new Date(at).toISOString(), status: path[path.length - 1], quote,
      customer: { name: p[0], phone: `2${Math.floor(R() * 9)}0000${String(10 + Math.floor(R() * 89))}`, governorate: p[1], delegation: p[2], address: p[3], notes: R() < .2 ? 'مثال ملاحظة: كلّموني بعد الخمسة.' : '' },
      history: path.map((status, k) => ({ at: new Date(Math.min(now, at + k * 14 * 3600000)).toISOString(), status })), adminNote: '', demo: true,
    });
  }
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function demoSnapshot(now: number): PublicSnapshot {
  const s = publicSeed(now); s.campaigns.push(...structuredClone(DEMO_CAMPAIGNS)); s.testimonials = demoTestimonials(now); return s;
}
/** The fictional customer shown in the demo account. */
export const DEMO_CUSTOMER = {
  name: 'سلمى المثالي', phone: '20000012', since: '2026-12-01',
  addresses: [{ label: 'الدار', governorate: 'أريانة', delegation: 'رواد', address: 'نهج المثال، عدد 12' }, { label: 'الخدمة', governorate: 'تونس', delegation: 'باردو', address: 'شارع التجربة، عدد 5، الطابق 2' }],
};
