import type { Millimes } from './types.ts';

export const DT = (dinars: number): Millimes => Math.round(dinars * 1000);

/** 29000 → "29 DT", 24650 → "24.650 DT". Isolated left-to-right, so Arabic text around it never flips the figure and the unit. */
export function formatMoney(m: Millimes, label = 'DT'): string {
  return `\u2066${plainMoney(m, label)}\u2069`;
}
/** Same amount without direction marks, for messages and files that leave the site. */
export const plainMoney = (m: Millimes, label = 'DT') => `${formatAmount(m)}\u00A0${label}`;
export function formatAmount(m: Millimes): string {
  const sign = m < 0 ? '−' : '';
  const v = Math.abs(Math.round(m));
  const whole = String(Math.floor(v / 1000)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F');
  const frac = v % 1000;
  return sign + whole + (frac ? '.' + String(frac).padStart(3, '0') : '');
}
/** Reads what a person types in the dashboard ("29", "24.650", "24,65") as millimes. */
export function parseMoney(text: string): Millimes | null {
  const t = text.replace(/[\s\u00A0\u202F]/g, '').replace(',', '.').replace(/(DT|TND|د\.?ت\.?)$/i, '');
  if (!/^\d{1,6}(\.\d{1,3})?$/.test(t)) return null;
  return Math.round(Number(t) * 1000);
}
