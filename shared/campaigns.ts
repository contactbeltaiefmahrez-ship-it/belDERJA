import type { Book, Bundle, Campaign, CampaignOffer } from './types.ts';

const H = 3_600_000;
export type CampaignPhase = 'draft' | 'paused' | 'scheduled' | 'running' | 'between' | 'ended';
export interface CampaignState {
  phase: CampaignPhase;
  /** Window that is running now, or the last/next one. */
  start: number; end: number;
  /** Start of the next round, when there is one. */
  next: number | null;
  round: number;
}

/**
 * Where a campaign stands at `now`. The window is a pure function of the stored dates and the clock,
 * so a page refresh can never restart the countdown, and every visitor sees the same deadline.
 */
export function campaignState(c: Campaign, now: number): CampaignState {
  const start = Date.parse(c.startsAt);
  const len = Math.max(1, c.durationHours) * H;
  const until = c.until ? Date.parse(c.until) : Infinity;
  if (c.status === 'draft') return { phase: 'draft', start, end: Math.min(start + len, until), next: null, round: 0 };
  let round = 0, s = start;
  if (c.recurring && now >= start) {
    const period = len + Math.max(0, c.pauseHours) * H;
    round = Math.floor((now - start) / period);
    s = start + round * period;
  }
  const e = Math.min(s + len, until);
  const nextStart = c.recurring ? s + len + Math.max(0, c.pauseHours) * H : null;
  const next = nextStart !== null && nextStart < until ? nextStart : null;
  if (c.status === 'paused') return { phase: 'paused', start: s, end: e, next: null, round };
  if (now < start) return { phase: 'scheduled', start, end: Math.min(start + len, until), next: start, round: 0 };
  if (now < e) return { phase: 'running', start: s, end: e, next, round };
  return { phase: next !== null ? 'between' : 'ended', start: s, end: e, next, round };
}

export const isRunning = (c: Campaign, now: number) => campaignState(c, now).phase === 'running';

export interface ActiveOffers {
  running: { campaign: Campaign; state: CampaignState }[];
  bundles: Bundle[];
  /** Deadline of each usable bundle (null = permanent price). When campaigns overlap, the latest deadline is the true one. */
  bundleDeadline: Map<string, number | null>;
  itemOffers: { campaign: Campaign; state: CampaignState; offer: Exclude<CampaignOffer, { type: 'bundles' }>; bookIds: string[] }[];
}

export function activeOffers(campaigns: Campaign[], bundles: Bundle[], books: Book[], now: number): ActiveOffers {
  const running = campaigns.map((campaign) => ({ campaign, state: campaignState(campaign, now) })).filter((x) => x.state.phase === 'running')
    .sort((a, b) => a.state.end - b.state.end);
  const visible = books.filter((b) => b.visible).map((b) => b.id);
  const bundleDeadline = new Map<string, number | null>();
  const usable: Bundle[] = [];
  for (const b of [...bundles].sort((x, y) => x.order - y.order)) {
    if (!b.active || (b.kind === 'fixed' && b.bookIds.some((id) => !visible.includes(id)))) continue;
    if (b.availability === 'always') { usable.push(b); bundleDeadline.set(b.id, null); continue; }
    const ends = running.filter((r) => r.campaign.bundleIds.includes(b.id)).map((r) => r.state.end);
    if (ends.length) { usable.push(b); bundleDeadline.set(b.id, Math.max(...ends)); }
  }
  const itemOffers = running.flatMap(({ campaign, state }) => campaign.offer.type === 'bundles' ? [] :
    [{ campaign, state, offer: campaign.offer, bookIds: campaign.bookIds.length ? campaign.bookIds.filter((id) => visible.includes(id)) : visible }]);
  return { running, bundles: usable, bundleDeadline, itemOffers };
}

/** The campaign the site talks about: the running one that ends first, else the next one to start. */
export function headlineCampaign(campaigns: Campaign[], now: number): { campaign: Campaign; state: CampaignState } | null {
  const all = campaigns.map((campaign) => ({ campaign, state: campaignState(campaign, now) }));
  const run = all.filter((x) => x.state.phase === 'running').sort((a, b) => a.state.end - b.state.end)[0];
  if (run) return run;
  return all.filter((x) => (x.state.phase === 'scheduled' || x.state.phase === 'between') && x.state.next !== null)
    .sort((a, b) => a.state.next! - b.state.next!)[0] ?? null;
}

export function splitRemaining(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  return { hours: Math.floor(t / 3600), minutes: Math.floor((t % 3600) / 60), seconds: t % 60, done: t === 0 };
}
