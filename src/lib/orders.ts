import type { Order } from '@shared/types';

/** The visitor's own confirmations, kept for this browser session only (shared phones are common). */
const KEY = 'bd:session-orders'; let memory: Order[] = [];
export function myOrders(): Order[] { try { const v = sessionStorage.getItem(KEY); if (v) memory = JSON.parse(v) as Order[]; } catch { /* sandbox: memory only */ } return memory; }
export function rememberOrder(o: Order) { memory = [o, ...myOrders().filter((x) => x.ref !== o.ref)].slice(0, 10); try { sessionStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* memory only */ } }
