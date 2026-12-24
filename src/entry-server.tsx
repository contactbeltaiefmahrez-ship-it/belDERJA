import { renderToString } from 'react-dom/server';
import { parse } from 'regexparam';
import type { PublicSnapshot } from '@shared/types';
import { App, routeFor } from './App';
import { headFor } from './lib/seo';

const idle = { demo: false, snapshot: () => new Promise<never>(() => {}), placeOrder: () => new Promise<never>(() => {}), getOrder: () => new Promise<never>(() => {}) };
export async function render(path: string, snapshot: PublicSnapshot, origin: string) {
  await routeFor(path, parse as never).load(); const head = headFor(path, snapshot, origin);
  return { html: renderToString(<App ssrPath={path} snapshot={snapshot} api={idle as never} />), head: head.html, status: head.status };
}
