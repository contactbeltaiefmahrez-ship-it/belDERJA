import type { CartLine, CustomerInput } from './types.ts';
import { GOVERNORATE_NAMES } from './locations.ts';

export type FieldErrors = Partial<Record<keyof CustomerInput, string>>;

const AR = '٠١٢٣٤٥٦٧٨٩', FA = '۰۱۲۳۴۵۶۷۸۹';
export const latinDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String(AR.indexOf(d))).replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)));

/** "20 638 918", "+216 20638918", "0021620638918", "٢٠٦٣٨٩١٨" → "20638918"; null when it is not a Tunisian number. */
export function normalizePhone(input: string): string | null {
  let d = latinDigits(input).replace(/[\s().\-\u00A0\u202F\u200E\u200F\u2066-\u2069]/g, '');
  d = d.replace(/^(\+216|00216)/, '');
  if (d.length === 11 && d.startsWith('216')) d = d.slice(3);
  // Tunisian numbering plan: 8 digits; 2, 4, 5, 9 = mobile, 3 = virtual/fixed, 7 = fixed
  return /^[234579]\d{7}$/.test(d) ? d : null;
}
export const formatPhone = (d: string) => `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}`;

export const LIMITS = { name: 80, delegation: 60, address: 240, notes: 500 } as const;
const squeeze = (s: string) => s.replace(/[\u0000-\u001F\u007F]+/g, ' ').replace(/\s+/g, ' ').trim();

export function cleanCustomer(c: Partial<CustomerInput>): CustomerInput {
  return {
    name: squeeze(String(c.name ?? '')).slice(0, LIMITS.name), phone: normalizePhone(String(c.phone ?? '')) ?? squeeze(String(c.phone ?? '')).slice(0, 30),
    governorate: squeeze(String(c.governorate ?? '')), delegation: squeeze(String(c.delegation ?? '')).slice(0, LIMITS.delegation),
    address: squeeze(String(c.address ?? '')).slice(0, LIMITS.address), notes: String(c.notes ?? '').replace(/[\u0000-\u0009\u000B-\u001F\u007F]+/g, ' ').trim().slice(0, LIMITS.notes),
  };
}

export function validateCustomer(input: Partial<CustomerInput>): { value: CustomerInput; errors: FieldErrors } {
  const value = cleanCustomer(input); const errors: FieldErrors = {};
  if (!value.name) errors.name = 'اكتب الاسم واللقب.';
  else if (value.name.length < 5 || !/\p{L}{2,}\s+\p{L}{2,}/u.test(value.name)) errors.name = 'اكتب الاسم واللقب مع بعضهم، كيما: سلمى بن عمر.';
  if (!String(input.phone ?? '').trim()) errors.phone = 'اكتب رقم التليفون باش نأكّدوا معاك.';
  else if (!normalizePhone(String(input.phone))) errors.phone = 'الرقم لازمو 8 أرقام تونسية، كيما: 20 123 456.';
  if (!GOVERNORATE_NAMES.includes(value.governorate)) errors.governorate = 'اختار الولاية.';
  if (value.delegation.length < 2) errors.delegation = 'اكتب المعتمدية.';
  if (value.address.length < 8) errors.address = value.address ? 'زيد تفاصيل: النهج، النومرو، ولّا حاجة معروفة قريبة.' : 'اكتب العنوان بالتفصيل.';
  return { value, errors };
}

export function cleanCart(lines: unknown, known: Set<string>, maxQty: number): CartLine[] {
  if (!Array.isArray(lines)) return [];
  const sum = new Map<string, number>();
  for (const l of lines.slice(0, 200)) {
    const id = (l as CartLine)?.bookId; const q = Math.floor(Number((l as CartLine)?.qty));
    if (typeof id === 'string' && known.has(id) && q > 0) sum.set(id, Math.min(maxQty, (sum.get(id) ?? 0) + q));
  }
  return [...sum].map(([bookId, qty]) => ({ bookId, qty }));
}
