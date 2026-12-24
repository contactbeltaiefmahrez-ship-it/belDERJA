import type { CartLine, CustomerInput, Order, OrderStatus, PublicSnapshot, Quote } from './types.ts';
import { quoteCart } from './pricing.ts';
import { cleanCart, validateCustomer, type FieldErrors } from './validation.ts';
import { formatMoney, plainMoney } from './money.ts';

export const STATUS: Record<OrderStatus, { label: string; customer: string }> = {
  new: { label: 'جديدة', customer: 'وصلتنا الكوموند' },
  confirmed: { label: 'مؤكّدة', customer: 'أكّدناها معاك' },
  preparing: { label: 'تتحضّر', customer: 'قاعدين نحضّروا فيها' },
  shipped: { label: 'خرجت', customer: 'خرجت من عندنا' },
  delivered: { label: 'وصلت', customer: 'وصلتك' },
  cancelled: { label: 'ملغية', customer: 'تلغات' },
  returned: { label: 'رجعت', customer: 'رجعتلنا' },
};
/** What the brand can do next from each status. */
export const NEXT: Record<OrderStatus, OrderStatus[]> = {
  new: ['confirmed', 'cancelled'], confirmed: ['preparing', 'cancelled'], preparing: ['shipped', 'cancelled'],
  shipped: ['delivered', 'returned'], delivered: ['returned'], cancelled: ['new'], returned: [],
};
export const OPEN_STATUSES: OrderStatus[] = ['new', 'confirmed', 'preparing', 'shipped'];

/** Orders whose customer details are no longer needed to serve them. */
export const isClosed = (o: Order) => ['delivered', 'cancelled', 'returned'].includes(o.status);
/** On the customer's request: removes who and where, keeps the books, the totals and the governorate for the figures. */
export function forgetCustomer(o: Order) { o.customer = { name: 'معطيات مفسوخة', phone: '', governorate: o.customer.governorate, delegation: '', address: '', notes: '' }; o.adminNote = ''; }
/** 1 → كتاب واحد, 2 → زوز كتب, 3–10 → n كتب, 11+ → n كتاب */
export const booksCount = (n: number) => n === 1 ? 'كتاب واحد' : n === 2 ? 'زوز كتب' : n <= 10 ? `${n} كتب` : `${n} كتاب`;

const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
/** BD-261222-7K4QX: date plus five unambiguous characters, easy to read on the phone. */
export function makeRef(now: number, random: () => number): string {
  const d = new Date(now + 3_600_000).toISOString();          // Tunisia is UTC+1 all year
  let tail = ''; for (let i = 0; i < 5; i++) tail += ALPHABET[Math.floor(random() * ALPHABET.length)];
  return `BD-${d.slice(2, 4)}${d.slice(5, 7)}${d.slice(8, 10)}-${tail}`;
}

export type PlaceResult = { ok: true; order: Order } | { ok: false; errors: FieldErrors; message: string; quote?: Quote };

/** The single place where an order is built. The price is always recomputed here, never taken from the browser. */
export function buildOrder(input: { lines: unknown; customer: Partial<CustomerInput>; expectedTotal?: number }, snap: PublicSnapshot, now: number, random: () => number, demo: boolean): PlaceResult {
  const { settings } = snap;
  if (!settings.checkout.open) return { ok: false, errors: {}, message: settings.checkout.closedText };
  const lines: CartLine[] = cleanCart(input.lines, new Set(snap.books.filter((b) => b.visible).map((b) => b.id)), settings.checkout.maxQty);
  if (!lines.length) return { ok: false, errors: {}, message: 'السلّة فارغة. زيد كتاب واحد على الأقلّ.' };
  const { value, errors } = validateCustomer(input.customer);
  if (Object.keys(errors).length) return { ok: false, errors, message: 'فمّا خانات ناقصة. صلّحهم وعاود.' };
  const quote = quoteCart(lines, { ...snap, now });
  if (typeof input.expectedTotal === 'number' && input.expectedTotal !== quote.total)
    return { ok: false, errors: {}, quote, message: `السوم تبدّل: المجموع توّا ${formatMoney(quote.total)}. ثبّت فيه وعاود أكّد.` };
  const at = new Date(now).toISOString();
  return { ok: true, order: { ref: makeRef(now, random), createdAt: at, status: 'new', customer: value, quote, history: [{ at, status: 'new' }], adminNote: '', demo } };
}

export function whatsappLink(number: string, message: string) {
  const d = number.replace(/\D/g, '');
  return `https://wa.me/${d.length === 8 ? '216' + d : d}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

export function orderMessage(o: Order): string {
  const l = o.quote.lines.map((x) => `• ${x.title} × ${x.qty}`).join('\n');
  return `${o.demo ? '(تجربة من نسخة العرض)\n' : ''}عسلامة، عملت كوموند من موقع belDERJA.\nالمرجع: ${o.ref}\n${l}\nالمجموع: ${plainMoney(o.quote.total)}${o.quote.delivery === null ? ' (بلا مصاريف التوصيل)' : ''}\nالاسم: ${o.customer.name}\nالتليفون: ${o.customer.phone}\nالعنوان: ${o.customer.address}، ${o.customer.delegation}، ${o.customer.governorate}`;
}
