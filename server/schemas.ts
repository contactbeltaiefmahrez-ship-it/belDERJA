import { z } from 'zod';

const id = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9-]{0,63}$/), text = (n: number) => z.string().max(n), money = z.number().int().min(0).max(10_000_000), iso = z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'date'), colour = z.string().regex(/^#[0-9A-Fa-f]{6}$/), on = z.enum(['ink', 'paper']);
const chapter = z.object({ num: z.number().int().nullable(), title: text(200), page: z.number().int().min(1).max(2000) });
export const book = z.object({
  id, code: text(20), title: text(160).min(1), subtitle: text(400), collectionId: id, numberInCollection: z.number().int().min(1).max(999), price: money.nullable(), visible: z.boolean(), featured: z.boolean(), order: z.number().int().min(0).max(999),
  colour, deep: colour, ground: colour, on, need: text(120), pitch: text(600).min(1), intro: text(2000), problem: text(1200), why: text(600), practical: text(1200), learn: z.array(text(200)).max(20), topics: z.array(text(200)).max(20), audience: z.array(text(200)).max(20), includes: z.array(text(120)).max(20), note: text(600),
  parts: z.array(z.object({ title: text(200), chapters: z.array(chapter).max(80) })).max(40), extras: z.array(chapter).max(40), excerpt: z.object({ text: text(600), page: z.number().int() }), figure: z.object({ alt: text(400), caption: text(300), page: z.number().int() }), spreads: z.array(z.number().int().min(1)).max(20),
  specs: z.object({ pages: z.number().int().min(1).max(3000), widthMm: z.number().min(10).max(1000), heightMm: z.number().min(10).max(1000), colourInterior: z.boolean() }), coverOverride: z.string().max(2_100_000).nullable(),
}).strict();
export const collection = z.object({ id, name: text(60).min(1), letter: text(4), colour, deep: colour, on, description: text(600), need: text(160), order: z.number().int() }).strict();
export const bundle = z.object({ id, title: text(120).min(1), description: text(300), kind: z.enum(['choice', 'fixed']), size: z.number().int().min(1).max(100), bookIds: z.array(id).max(100), price: money.min(1), active: z.boolean(), availability: z.enum(['campaign', 'always']), order: z.number().int() }).strict();
export const campaign = z.object({
  id, name: text(120).min(1), message: text(200), status: z.enum(['draft', 'active', 'paused']), startsAt: iso, durationHours: z.number().int().min(1).max(8760), recurring: z.boolean(), pauseHours: z.number().int().min(0).max(8760), until: iso.nullable(),
  offer: z.discriminatedUnion('type', [z.object({ type: z.literal('bundles') }), z.object({ type: z.literal('percent'), value: z.number().min(1).max(90) }), z.object({ type: z.literal('amount'), value: money.min(1) }), z.object({ type: z.literal('price'), value: money.min(1) })]), bundleIds: z.array(id).max(100), bookIds: z.array(id).max(200), updatedAt: z.string(),
}).strict();
/** Production never accepts the demo flag: a placeholder can not become a published review. */
export const testimonial = z.object({ id, name: text(80).min(2), text: text(1500).min(5), date: iso, bookId: id.nullable(), status: z.enum(['pending', 'approved', 'hidden']), demo: z.literal(false) }).strict();
const sec = z.object({ title: text(200), text: text(1200) });
export const content = z.object({
  announcement: z.object({ enabled: z.boolean(), text: text(200) }), hero: z.object({ title: text(120).min(1), text: text(600), primary: text(60).min(1), secondary: text(60).min(1) }), story: z.object({ title: text(200), lines: z.array(text(800)).max(6), closing: text(300) }),
  books: sec, collections: sec, why: sec, bundles: sec, readers: sec.extend({ empty: text(600) }), order: z.object({ title: text(200), steps: z.array(sec).max(6) }), faq: z.array(z.object({ q: text(300), a: text(1500) })).max(40), contact: sec, terms: text(40000),
}).strict();
export const settings = z.object({
  whatsapp: z.string().regex(/^[234579]\d{7}$/), whatsappMessage: text(300), email: z.email().max(200).nullable(), currency: z.object({ code: z.string().regex(/^[A-Z]{3}$/), label: text(8).min(1) }), defaultPrice: money.min(1),
  delivery: z.object({ configured: z.boolean(), fee: money.nullable(), freeFrom: money.nullable(), text: text(600) }), payment: z.object({ configured: z.boolean(), text: text(600) }), checkout: z.object({ open: z.boolean(), maxQty: z.number().int().min(1).max(100), closedText: text(400), confirmText: text(400) }), campaignDefaults: z.object({ durationHours: z.number().int().min(1).max(8760), pauseHours: z.number().int().min(0).max(8760) }),
}).strict();
export const placeOrder = z.object({ lines: z.array(z.object({ bookId: z.string().max(64), qty: z.number() })).max(200), customer: z.object({ name: text(200), phone: text(60), governorate: text(60), delegation: text(200), address: text(1000), notes: text(2000) }), expectedTotal: z.number().int(), key: z.string().regex(/^[A-Za-z0-9-]{8,80}$/) });
export const lookup = z.object({ ref: text(40), phone: text(60) }); export const login = z.object({ user: text(80), password: text(200) }); export const status = z.object({ status: z.enum(['new', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled', 'returned']), note: text(500) }); export const note = z.object({ note: text(2000) });
