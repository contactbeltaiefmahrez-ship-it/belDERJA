/** Central data model, shared by the browser, the demo and the production server. Money is always an integer number of millimes (1 DT = 1000). */
export type Millimes = number;
export type ISODate = string;

export interface Chapter { num: number | null; title: string; page: number }
export interface Part { title: string; chapters: Chapter[] }
export interface Excerpt { text: string; page: number }

export interface Book {
  /** Also the URL slug. */
  id: string;
  code: string;
  title: string;
  subtitle: string;
  collectionId: string;
  numberInCollection: number;
  /** null = the default price from settings. */
  price: Millimes | null;
  visible: boolean;
  featured: boolean;
  order: number;
  /** Cover colour (never changed by the site), a readable deep tone of it, and the colour used as a full-bleed ground. */
  colour: string; deep: string; ground: string; on: 'ink' | 'paper';
  need: string;
  pitch: string;
  intro: string;
  problem: string;
  why: string;
  practical: string;
  learn: string[];
  topics: string[];
  audience: string[];
  includes: string[];
  note: string;
  parts: Part[];
  extras: Chapter[];
  excerpt: Excerpt;
  figure: { alt: string; caption: string; page: number };
  /** Right-hand page number of each sample spread. */
  spreads: number[];
  specs: { pages: number; widthMm: number; heightMm: number; colourInterior: boolean };
  /** Optional replacement cover uploaded in the dashboard (data URL or path). */
  coverOverride: string | null;
}

export interface Collection { id: string; name: string; letter: string; colour: string; deep: string; on: 'ink' | 'paper'; description: string; need: string; order: number }

export interface Bundle {
  id: string;
  title: string;
  description: string;
  /** choice = any `size` books; fixed = exactly the books listed. */
  kind: 'choice' | 'fixed';
  size: number;
  bookIds: string[];
  price: Millimes;
  active: boolean;
  /** campaign = only while a running campaign includes it; always = permanent price, no countdown. */
  availability: 'campaign' | 'always';
  order: number;
}

export type CampaignStatus = 'draft' | 'active' | 'paused';
export type CampaignOffer =
  | { type: 'bundles' }
  | { type: 'percent'; value: number }
  | { type: 'amount'; value: Millimes }
  | { type: 'price'; value: Millimes };

export interface Campaign {
  id: string;
  name: string;
  message: string;
  status: CampaignStatus;
  startsAt: ISODate;
  durationHours: number;
  recurring: boolean;
  /** Full-price hours between two rounds of a recurring campaign. */
  pauseHours: number;
  /** Optional hard stop for a recurring campaign. */
  until: ISODate | null;
  offer: CampaignOffer;
  /** Bundles unlocked while the campaign runs. */
  bundleIds: string[];
  /** Books that get the item discount (percent / amount / price offers). Empty = all books. */
  bookIds: string[];
  updatedAt: ISODate;
}

export interface Testimonial {
  id: string; name: string; text: string; date: ISODate; bookId: string | null;
  status: 'pending' | 'approved' | 'hidden';
  /** Demo entries carry this flag and can never be published by the production server. */
  demo: boolean;
}

export interface CartLine { bookId: string; qty: number }

export interface AppliedOffer {
  kind: 'bundle' | 'item';
  id: string; title: string; times: number;
  bookIds: string[];
  fullPrice: Millimes; price: Millimes; saving: Millimes;
}
export interface Quote {
  lines: { bookId: string; title: string; qty: number; unit: Millimes; total: Millimes }[];
  count: number;
  subtotal: Millimes;
  offers: AppliedOffer[];
  discount: Millimes;
  /** null while the delivery fee has not been configured. */
  delivery: Millimes | null;
  total: Millimes;
}

export interface CustomerInput { name: string; phone: string; governorate: string; delegation: string; address: string; notes: string }
export type OrderStatus = 'new' | 'confirmed' | 'preparing' | 'shipped' | 'delivered' | 'cancelled' | 'returned';
export interface Order {
  ref: string; createdAt: ISODate; status: OrderStatus;
  customer: CustomerInput; quote: Quote;
  history: { at: ISODate; status: OrderStatus; note?: string }[];
  adminNote: string; demo: boolean;
}

export interface SiteContent {
  announcement: { enabled: boolean; text: string };
  hero: { title: string; text: string; primary: string; secondary: string };
  story: { title: string; lines: string[]; closing: string };
  books: { title: string; text: string };
  collections: { title: string; text: string };
  why: { title: string; text: string };
  bundles: { title: string; text: string };
  readers: { title: string; text: string; empty: string };
  order: { title: string; steps: { title: string; text: string }[] };
  faq: { q: string; a: string }[];
  contact: { title: string; text: string };
  terms: string;
}

export interface Settings {
  whatsapp: string;
  whatsappMessage: string;
  /** null until the official address is confirmed: the site then shows no email at all. */
  email: string | null;
  currency: { code: string; label: string };
  defaultPrice: Millimes;
  delivery: { configured: boolean; fee: Millimes | null; freeFrom: Millimes | null; text: string };
  payment: { configured: boolean; text: string };
  checkout: { open: boolean; maxQty: number; closedText: string; confirmText: string };
  campaignDefaults: { durationHours: number; pauseHours: number };
}

/** Everything a visitor's browser is allowed to know. */
export interface PublicSnapshot {
  books: Book[]; collections: Collection[]; bundles: Bundle[]; campaigns: Campaign[];
  testimonials: Testimonial[]; content: SiteContent; settings: Settings;
  serverTime: number;
}
