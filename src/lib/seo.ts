import type { Book, PublicSnapshot } from '@shared/types';
import { plainMoney } from '@shared/money';
import { unitPrice } from '@shared/pricing';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const bookMeta = (b: Book) => ({ title: `${b.title} | belDERJA`, description: `${b.pitch} كتاب مطبوع بالدارجة التونسية، ${b.specs.pages} صفحة بالألوان.` });
/** Title and description of the public pages. The price comes from the live settings, so it can never go stale here. */
export const PAGE_META = {
  '/': (s: PublicSnapshot) => ({ title: 'belDERJA بالدارجة: كتب تتقرا كيما نحكيو', description: `كتب مطبوعة بالدارجة التونسية: مشاريع، تسويق، تجارة إلكترونية، فلوس، ذكاء اصطناعي، طبخ، Gym، محتوى، Freelance وتواصل. ${plainMoney(s.settings.defaultPrice, s.settings.currency.label)} للكتاب.` }),
  '/books': (_: PublicSnapshot) => ({ title: 'الكتب الكل | belDERJA', description: 'كتب belDERJA الكل: شنوّة في كل كتاب، لشكون، وقدّاش.' }),
  '/offers': (_: PublicSnapshot) => ({ title: 'العروض والباقات | belDERJA', description: 'اختار كتبك وشوف السوم ينزل كل ما تزيد كتاب.' }),
  '/track': (_: PublicSnapshot) => ({ title: 'تتبّع كوموند | belDERJA', description: 'اكتب مرجع الكوموند ورقم التليفون وشوف وين وصلت.' }),
  '/privacy': (_: PublicSnapshot) => ({ title: 'معطياتك الشخصية | belDERJA', description: 'شنوّة ناخذو من معطياتك كي تكوموندي، علاش، وكيفاش تطلب باش نفسخوها.' }),
  '/terms': (_: PublicSnapshot) => ({ title: 'شروط البيع | belDERJA', description: 'شروط البيع متاع belDERJA.' }),
};
/** Title, description, social preview and structured data for each address. Only verified facts go into the structured data. */
export function headFor(path: string, s: PublicSnapshot, origin: string): { html: string; status: number } {
  const id = /^\/books\/([^/]+)$/.exec(path)?.[1]; const b = id ? s.books.find((x) => x.id === id && x.visible) : undefined; const known = path in PAGE_META && (path !== '/terms' || s.content.terms) ? PAGE_META[path as keyof typeof PAGE_META](s) : undefined; const open = !!known || !!b;
  const { title, description } = b ? bookMeta(b) : known ?? { title: 'belDERJA', description: 'كتب مطبوعة بالدارجة التونسية.' }; const url = origin + (path === '/' ? '/' : path); const image = b ? `${origin}/scenes/og-${b.id}.jpg` : `${origin}/scenes/og.jpg`;
  const ld: unknown[] = [{ '@context': 'https://schema.org', '@type': 'Organization', name: 'belDERJA', alternateName: 'بالدارجة', url: origin + '/', logo: `${origin}/brand/logo.svg`, slogan: 'المعرفة، بالدارجة.', contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', telephone: `+216${s.settings.whatsapp}`, availableLanguage: ['aeb', 'ar', 'fr'] } }];
  if (b) ld.push({ '@context': 'https://schema.org', '@type': ['Product', 'Book'], name: b.title, description: b.pitch, image: [`${origin}/books/${b.id}/front-1000.webp`], url, inLanguage: 'aeb', bookFormat: 'https://schema.org/Paperback', numberOfPages: b.specs.pages, author: { '@type': 'Person', name: 'محرز باللطيف' }, publisher: { '@type': 'Organization', name: 'belDERJA' }, brand: { '@type': 'Brand', name: 'belDERJA' }, sku: b.id, offers: { '@type': 'Offer', url, priceCurrency: s.settings.currency.code, price: (unitPrice(b, s.settings) / 1000).toFixed(3), itemCondition: 'https://schema.org/NewCondition' } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'الكتب', item: `${origin}/books` }, { '@type': 'ListItem', position: 2, name: b.title, item: url }] });
  if (path === '/books' || path === '/') ld.push({ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: s.books.filter((x) => x.visible).map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: `${origin}/books/${x.id}`, name: x.title })) });
  const m = (p: string, c: string, a = 'property') => `<meta ${a}="${p}" content="${esc(c)}">`;
  return { status: open || /^\/(checkout|track|demo|admin|order|terms)(\/|$)/.test(path) ? 200 : 404, html: [`<title>${esc(title)}</title>`, m('description', description, 'name'), m('robots', open ? 'index, follow' : 'noindex, nofollow', 'name'), `<link rel="canonical" href="${esc(url)}">`, m('og:type', b ? 'book' : 'website'), m('og:site_name', 'belDERJA'), m('og:locale', 'ar_TN'), m('og:title', title), m('og:description', description), m('og:url', url), m('og:image', image), m('og:image:width', '1200'), m('og:image:height', '630'), m('twitter:card', 'summary_large_image', 'name'), ...ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`)].join('\n    ') };
}
