/**
 * Analytics readiness. Nothing is sent anywhere until a listener is registered: events are only handed to subscribers.
 * To activate a service, call `onTrack((name, data) => …)` once its account and the visitor's consent exist.
 */
export type EventName = 'page_view' | 'product_view' | 'add_to_cart' | 'begin_checkout' | 'purchase' | 'campaign_view';
type Listener = (name: EventName, data: Record<string, unknown>) => void;
const listeners = new Set<Listener>();
export const onTrack = (l: Listener) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function track(name: EventName, data: Record<string, unknown> = {}) { listeners.forEach((l) => { try { l(name, data); } catch { /* a tracker must never break the shop */ } }); }
