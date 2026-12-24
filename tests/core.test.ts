import { describe, expect, it } from 'vitest';
import { quoteCart, nextStep } from '../shared/pricing.ts';
import { campaignState, activeOffers, headlineCampaign } from '../shared/campaigns.ts';
import { publicSeed } from '../shared/seed/store.ts';
import { demoOrders, demoSnapshot } from '../shared/seed/demo.ts';
import { normalizePhone, validateCustomer, cleanCart } from '../shared/validation.ts';
import { buildOrder, whatsappLink } from '../shared/order.ts';
import { formatMoney, plainMoney, parseMoney, DT } from '../shared/money.ts';
import { overview } from '../shared/stats.ts';
import type { Campaign } from '../shared/types.ts';

const RUN = Date.parse('2026-12-23T12:00:00+01:00');       // inside the first round
const GAP = Date.parse('2026-12-25T12:00:00+01:00');       // pause between two rounds
const ctx = (now = RUN) => ({ ...publicSeed(now), now });
const ids = publicSeed(RUN).books.map((b) => b.id);
const cart = (n: number) => ids.slice(0, n).map((bookId) => ({ bookId, qty: 1 }));
const H = 3600000;

describe('catalogue', () => {
  it('has ten books at 29 DT with real chapters', () => {
    const s = publicSeed(RUN); expect(s.books).toHaveLength(10); expect(new Set(s.books.map((b) => b.collectionId)).size).toBe(10);
    for (const b of s.books) { expect(quoteCart([{ bookId: b.id, qty: 1 }], ctx()).total).toBe(DT(29)); expect(b.parts.length).toBeGreaterThan(3); expect(b.learn).toHaveLength(6); expect(s.collections.some((c) => c.id === b.collectionId)).toBe(true); }
  });
});

describe('bundles', () => {
  it.each([[1, 29], [2, 54], [3, 75], [4, 104], [5, 119], [6, 148], [7, 173], [8, 194], [9, 223], [10, 219]])('%i books cost %i DT while the campaign runs', (n, dt) => expect(quoteCart(cart(n), ctx()).total).toBe(DT(dt)));
  it('counts copies of the same book', () => { const q = quoteCart([{ bookId: 'cuisine', qty: 3 }], ctx()); expect(q.total).toBe(DT(75)); expect(q.discount).toBe(DT(12)); });
  it('goes back to the normal price as soon as the round ends', () => {
    const end = Date.parse('2026-12-24T20:00:00+01:00');
    expect(quoteCart(cart(3), ctx(end - 1)).total).toBe(DT(75)); expect(quoteCart(cart(3), ctx(end)).total).toBe(DT(87)); expect(quoteCart(cart(3), ctx(GAP)).offers).toHaveLength(0);
    expect(quoteCart(cart(3), ctx(end + 24 * H)).total).toBe(DT(75));
  });
  it('keeps a permanent bundle outside campaigns', () => { const c = ctx(GAP); c.bundles[1].availability = 'always'; expect(quoteCart(cart(3), c).total).toBe(DT(75)); });
  it('applies a fixed bundle only with its own books', () => {
    const c = ctx(GAP); c.bundles.push({ id: 'f', title: 'f', description: '', kind: 'fixed', size: 2, bookIds: ['projet', 'flous'], price: DT(50), active: true, availability: 'always', order: 9 });
    expect(quoteCart([{ bookId: 'projet', qty: 1 }, { bookId: 'flous', qty: 1 }], c).total).toBe(DT(50)); expect(quoteCart([{ bookId: 'projet', qty: 1 }, { bookId: 'ai', qty: 1 }], c).total).toBe(DT(58));
    expect(quoteCart([{ bookId: 'projet', qty: 2 }, { bookId: 'flous', qty: 2 }, { bookId: 'ai', qty: 1 }], c).total).toBe(DT(129));
  });
  it('never charges more than the normal price', () => { const c = ctx(); c.bundles[0].price = DT(70); expect(quoteCart(cart(2), c).total).toBe(DT(58)); });
  it('suggests the next useful step', () => { expect(nextStep(cart(9), ctx())).toMatchObject({ add: 1, total: DT(219), cheaper: true }); expect(nextStep(cart(1), ctx())).toMatchObject({ add: 1, total: DT(54), cheaper: false }); expect(nextStep(cart(10), ctx())).toBeNull(); });
});

describe('campaigns', () => {
  const base: Campaign = { ...publicSeed(RUN).campaigns[0] }; const start = Date.parse(base.startsAt);
  it('lasts exactly 48 hours from its stored start, whatever the refresh time', () => {
    for (const t of [0, 1, 5 * H, 47.99 * H]) { const s = campaignState(base, start + t); expect(s.phase).toBe('running'); expect(s.end).toBe(start + 48 * H); }
    expect(campaignState(base, start + 48 * H).phase).toBe('between');
  });
  it('renews after the announced pause', () => { const s = campaignState(base, start + 72 * H); expect(s).toMatchObject({ phase: 'running', round: 1, start: start + 72 * H, end: start + 120 * H }); expect(campaignState(base, start + 60 * H).next).toBe(start + 72 * H); });
  it('ends for good when it is not recurring', () => { const s = campaignState({ ...base, recurring: false }, start + 48 * H); expect(s).toMatchObject({ phase: 'ended', next: null }); });
  it('respects draft, paused, scheduled and a final date', () => {
    expect(campaignState({ ...base, status: 'paused' }, start + H).phase).toBe('paused'); expect(campaignState({ ...base, status: 'draft' }, start + H).phase).toBe('draft'); expect(campaignState(base, start - H).phase).toBe('scheduled');
    expect(campaignState({ ...base, until: new Date(start + 10 * H).toISOString() }, start + 11 * H).phase).toBe('ended');
    const c = ctx(); c.campaigns[0].status = 'paused'; expect(quoteCart(cart(3), c).total).toBe(DT(87));
  });
  it('resolves overlapping campaigns in the customer’s favour without stacking', () => {
    const c = ctx(); c.campaigns.push({ ...base, id: 'p', name: 'p', recurring: false, durationHours: 100, offer: { type: 'percent', value: 10 }, bundleIds: ['b3'], bookIds: [] });
    expect(quoteCart(cart(1), c).total).toBe(DT(26.1)); expect(quoteCart(cart(3), c).total).toBe(DT(75)); expect(quoteCart(cart(2), c).total).toBe(DT(52.2)); expect(quoteCart(cart(4), c).total).toBe(DT(101.1));
    const o = activeOffers(c.campaigns, c.bundles, c.books, c.now); expect(o.bundleDeadline.get('b3')).toBe(start + 100 * H); expect(o.bundleDeadline.get('b2')).toBe(start + 48 * H); expect(headlineCampaign(c.campaigns, c.now)!.campaign.id).toBe('c-48h');
  });
});

describe('checkout', () => {
  const ok = { name: 'سلمى بن عمر', phone: '+216 20 123 456', governorate: 'أريانة', delegation: 'رواد', address: 'نهج المثال، عدد 12', notes: '' };
  it.each([['20 638 918', '20638918'], ['+216 20638918', '20638918'], ['0021698123456', '98123456'], ['٥٥١٢٣٤٥٦', '55123456'], ['71 123 456', '71123456'], ['1234567', null], ['12345678', null], ['+33612345678', null], ['abc', null]])('phone %s → %s', (a, b) => expect(normalizePhone(a)).toBe(b));
  it('accepts a complete form and names each missing field', () => { expect(validateCustomer(ok).errors).toEqual({}); expect(Object.keys(validateCustomer({}).errors).sort()).toEqual(['address', 'delegation', 'governorate', 'name', 'phone']); expect(validateCustomer({ ...ok, name: 'سلمى' }).errors.name).toBeTruthy(); });
  it('recomputes the price and refuses a stale total', () => {
    const s = publicSeed(RUN); const r = buildOrder({ lines: cart(3), customer: ok, expectedTotal: DT(75) }, s, RUN, () => .5, false); expect(r.ok && r.order.quote.total).toBe(DT(75)); expect(r.ok && /^BD-261223-[2-9A-Z]{5}$/.test(r.order.ref)).toBe(true);
    const late = buildOrder({ lines: cart(3), customer: ok, expectedTotal: DT(75) }, s, GAP, () => .5, false); expect(late.ok).toBe(false); expect(!late.ok && late.quote?.total).toBe(DT(87));
  });
  it('drops unknown books and absurd quantities', () => { expect(cleanCart([{ bookId: 'x', qty: 1 }, { bookId: 'ai', qty: 999 }, { bookId: 'ai', qty: -2 }, null], new Set(ids), 20)).toEqual([{ bookId: 'ai', qty: 20 }]); });
  it('builds the right WhatsApp link', () => expect(whatsappLink('20638918', 'أهلا')).toBe(`https://wa.me/21620638918?text=${encodeURIComponent('أهلا')}`));
  it('leaves delivery out of the total until it is configured', () => { const c = ctx(); expect(quoteCart(cart(1), c).delivery).toBeNull(); c.settings.delivery = { configured: true, fee: DT(7), freeFrom: DT(100), text: '' }; expect(quoteCart(cart(1), c).total).toBe(DT(36)); expect(quoteCart(cart(5), c).delivery).toBe(0); });
});

describe('money and demo data', () => {
  it('formats and reads dinars', () => { expect(plainMoney(DT(29))).toBe('29\u00A0DT'); expect(formatMoney(24650)).toBe('\u206624.650\u00A0DT\u2069'); expect(parseMoney('24,65')).toBe(24650); expect(parseMoney('29 DT')).toBe(29000); expect(parseMoney('x')).toBeNull(); });
  it('marks every demo order and review', () => { const o = demoOrders(RUN); expect(o.length).toBe(34); expect(o.every((x) => x.demo)).toBe(true); expect(demoSnapshot(RUN).testimonials.every((t) => t.demo)).toBe(true); const v = overview(o, publicSeed(RUN).bundles, RUN); expect(v.byStatus.reduce((s, x) => s + x.count, 0)).toBe(34); expect(v.revenue).toBeGreaterThan(0); });
});
