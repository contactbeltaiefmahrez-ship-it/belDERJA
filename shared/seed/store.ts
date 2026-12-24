/** Starting configuration of the shop. Everything here is editable from the dashboard. */
import type { Bundle, Campaign, PublicSnapshot, Settings, SiteContent } from '../types.ts';
import { DT } from '../money.ts';
import { BOOKS, COLLECTIONS } from './books.ts';

export const BUNDLES: Bundle[] = [
  { id: 'b2', title: 'زوز كتب', description: 'واحد ليك، وواحد تهديه.', kind: 'choice', size: 2, bookIds: [], price: DT(54), active: true, availability: 'campaign', order: 1 },
  { id: 'b3', title: 'ثلاثة كتب', description: 'كيما المشروع، التسويق والفلوس مع بعضهم.', kind: 'choice', size: 3, bookIds: [], price: DT(75), active: true, availability: 'campaign', order: 2 },
  { id: 'b5', title: 'خمسة كتب', description: 'نصّ المكتبة، وكل واحد في الدار يلقى كتابو.', kind: 'choice', size: 5, bookIds: [], price: DT(119), active: true, availability: 'campaign', order: 3 },
  { id: 'b10', title: 'العشرة الكل', description: 'المكتبة كاملة: السلاسل العشرة على رفّ واحد.', kind: 'choice', size: 10, bookIds: [], price: DT(219), active: true, availability: 'campaign', order: 4 },
];

/** Ideas shown in the bundle builder: they only pre-select books, the price rule stays the same. */
export const PACK_IDEAS: { title: string; bookIds: string[] }[] = [
  { title: 'باقة المشروع', bookIds: ['projet', 'marketing', 'ecommerce'] },
  { title: 'باقة الفلوس', bookIds: ['projet', 'flous'] },
  { title: 'باقة اللي يخدم لحسابو', bookIds: ['freelance', 'contenu', 'tawasol'] },
  { title: 'باقة الدار', bookIds: ['cuisine', 'flous', 'ai', 'gym', 'tawasol'] },
];

export const CAMPAIGNS: Campaign[] = [
  {
    id: 'c-48h', name: 'عرض الـ 48 ساعة', message: 'كل ما تزيد كتاب، السوم ينزل.', status: 'active', startsAt: '2026-12-22T20:00:00+01:00', durationHours: 48,
    recurring: true, pauseHours: 24, until: null, offer: { type: 'bundles' }, bundleIds: ['b2', 'b3', 'b5', 'b10'], bookIds: [], updatedAt: '2026-12-22T18:00:00+01:00',
  },
];

export const CONTENT: SiteContent = {
  announcement: { enabled: true, text: 'كتب مطبوعة ورق، بالدارجة التونسية.' },
  hero: {
    title: 'كتب تتقرا كيما نحكيو.',
    text: 'عشرة كتب مطبوعة ورق، في المشاريع، الفلوس، التسويق والطياب. كل فكرة مفسّرة بالدارجة، بمثال من تونس، وبحاجة تطبّقها بيدّك.',
    primary: 'اكتشف الكتب', secondary: 'كيفاش تخدم belDERJA؟',
  },
  story: {
    title: 'ثلاثة حروف ما تلقاهمش في الفصحى.',
    lines: [
      'ڨ في «ڨراج»، ڥ في «ڥيديو»، پ في «پيتزا». نحكيو بيهم كل نهار، وكل واحد فيهم حرف عربي زدنالو ثلاثة نقاط.',
      'هذا بالضبط اللي نعملوه في الكتب. ناخذو المعرفة كيما هي، ونزيدولها اللي يقرّبها ليك: كلامك، الدينار، الحومة، والإدارة اللي تعرفها.',
    ],
    closing: 'المعلومة تقعد صحيحة. الكلام يولّي متاعك.',
  },
  books: { title: 'العشرة كتب', text: 'كل كتاب يبدا من حاجة تحبّ تعملها. كلّهم ورق، 160 صفحة بالألوان، وبنفس السوم.' },
  collections: { title: 'شنوّة تحبّ تعمل؟', text: 'كل سلسلة عندها لونها، وكل لون عندو موضوع.' },
  why: { title: 'نفس الفكرة، بكلامك.', text: 'بدّل بين الفصحى والدارجة وشوف الفرق. النصّ بالدارجة منقول من الكتاب كيما هو.' },
  bundles: { title: 'كل ما تزيد كتاب، السوم ينزل.', text: 'إنتي تختار الكتب وتخلطهم كيما تحبّ. وتنجّم تاخو نفس الكتاب مرّتين باش تهدي واحد.' },
  readers: {
    title: 'حلّ أي كتاب، تلقى جملة تخدم بيها', text: 'جمل من داخل الكتب، ومعاها رقم الصفحة.',
    empty: 'مازلنا ما نشرنا حتّى رأي، وما نحبّوش نخترعوا. كي تقرا كتابك، ابعثلنا رايك، وننشروه كيما هو وبموافقتك.',
  },
  order: {
    title: 'كيفاش تكوموندي', steps: [
      { title: 'اختار كتبك', text: 'زيد كتاب ولّا باقة للسلّة. السوم يتحسب وحدو.' },
      { title: 'اكتب عنوانك', text: 'الاسم، التليفون والعنوان. بلا حساب وبلا كلمة سرّ.' },
      { title: 'نأكّدوا معاك', text: 'نكلّموك ولّا نبعثولك على واتساب باش نثبّتوا الكوموند، التوصيل والخلاص، قبل ما نبعثو أي حاجة.' },
    ],
  },
  faq: [
    { q: 'الكتب هاذي ورق ولّا PDF؟', a: 'ورق. كتب مطبوعة، قياس A5 (148 على 210 ملم)، 160 صفحة بالألوان.' },
    { q: 'لازمني نعمل حساب باش نشري؟', a: 'لا. تكوموندي بالاسم، رقم التليفون والعنوان، وفي الآخر تاخو مرجع تتبّع بيه الكوموند.' },
    { q: 'قدّاش التوصيل، وقدّاش يطوّل؟', a: '{delivery}' },
    { q: 'كيفاش نخلّص؟', a: '{payment}' },
    { q: 'كي يوفى العرض، شنوّة يصير؟', a: 'السوم يرجع للعادي. العرض دوري: يخدم مدّة محدودة، يوقف، وينجّم يرجع. الموقع يقولك بالضبط وقتاش يوفى ووقتاش يرجع.' },
    { q: 'أنهي دارجة تكتبو بيها؟', a: 'دارجة تونسية بسيطة، بلا كلمات ما تتفهم كان في جهة وحدة. الكلمات التقنية نخلّيوها كيما تتقال في الخدمة، ونفسّروها أوّل مرّة تجي.' },
  ],
  contact: { title: 'عندك سؤال؟', text: 'ابعثلنا على واتساب: على كتاب، على كوموند، ولّا على موضوع تحبّ تقراه بالدارجة.' },
  terms: '',
};

export const SETTINGS: Settings = {
  whatsapp: '20638918', whatsappMessage: 'عسلامة، نحب نستفسر على كتب belDERJA.', email: null,
  currency: { code: 'TND', label: 'DT' }, defaultPrice: DT(29),
  delivery: { configured: false, fee: null, freeFrom: null, text: 'مصاريف ووقت التوصيل نقولولك عليهم في التأكيد، قبل ما نبعثو الكوموند.' },
  payment: { configured: false, text: 'ما تخلّص شي في الموقع. طريقة الخلاص نتّفقوا عليها معاك في التأكيد.' },
  checkout: { open: true, maxQty: 20, closedText: 'الكوموندات واقفة توّا. ابعثلنا على واتساب ونقولولك وقتاش ترجع.', confirmText: 'نكلّموك ولّا نبعثولك على واتساب باش نأكّدوا الكوموند.' },
  campaignDefaults: { durationHours: 48, pauseHours: 24 },
};

/** Real definitions from the books (left as printed), next to a standard-Arabic wording written for comparison. */
export const COMPARE: { term: string; bookId: string; page: number; derja: string; fus7a: string }[] = [
  { term: 'نقطة التعادل', bookId: 'projet', page: 73, derja: 'عدد البيوعات اللي يلزمك باش تغطّي المصاريف الثابتة الكل. تحتها تخسر، فوقها تربح.', fus7a: 'مستوى المبيعات الذي تتساوى عنده الإيرادات الإجمالية والتكاليف الإجمالية، فلا تحقّق المؤسسة عنده ربحًا ولا تتكبّد خسارة.' },
  { term: 'صندوق الطوارئ', bookId: 'flous', page: 57, derja: 'فلوس على جنب، في بلاصة قريبة ومنفصلة، ما تتمسّش إلا لمصروف ضروري، ما كانش متوقّع، وما ينجّمش يستنّى.', fus7a: 'احتياطيّ نقديّ عالي السيولة يُخصَّص لمجابهة النفقات الطارئة غير المتوقّعة، بمعزل عن حسابات الإنفاق الجاري.' },
  { term: 'الـ Scope', bookId: 'freelance', page: 84, derja: 'القائمة المكتوبة متاع الحاجات اللي داخلة في المشروع، والحاجات اللي موش داخلة.', fus7a: 'وثيقة تحدّد نطاق الأعمال والمخرجات المتعاقد عليها، وتستثني صراحةً ما يخرج عن التزامات مقدّم الخدمة.' },
];

export const publicSeed = (now: number): PublicSnapshot => structuredClone({
  books: BOOKS, collections: COLLECTIONS, bundles: BUNDLES, campaigns: CAMPAIGNS, testimonials: [], content: CONTENT, settings: SETTINGS, serverTime: now,
});
