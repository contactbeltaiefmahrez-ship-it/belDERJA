import { Suspense, use, useEffect, type ComponentType } from 'react';
import { Route, Router, Switch, matchRoute } from 'wouter';
import type { PublicSnapshot } from '@shared/types';
import { IS_DEMO_BUILD } from '@/lib/env';
import { ShopProvider, useShop } from '@/lib/shop';
import { useHashPath } from '@/lib/router';
import { Loader } from '@/components/bits';
import type { ShopApi } from '@/lib/api';

type Page = ComponentType<{ params: Record<string, string | undefined> }> & { load: () => Promise<unknown> };
/** Code-split page that can be loaded before rendering, on the server and before hydration. */
function page(loader: () => Promise<{ default: ComponentType<any> }>): Page {
  let C: ComponentType<any> | null = null, p: Promise<void> | null = null; const load = () => (p ??= loader().then((m) => { C = m.default; }));
  const P = ((props) => { if (!C) use(load()); const X = C!; return <X {...props} />; }) as Page; P.load = load; return P;
}
export const ROUTES: { path: string; page: Page }[] = [
  { path: '/', page: page(() => import('./features/home/Home')) },
  { path: '/books', page: page(() => import('./features/books/BooksPage')) },
  { path: '/books/:id', page: page(() => import('./features/books/BookPage')) },
  { path: '/offers', page: page(() => import('./features/books/OffersPage')) },
  { path: '/checkout', page: page(() => import('./features/checkout/CheckoutPage')) },
  { path: '/order/:ref', page: page(() => import('./features/checkout/OrderPage')) },
  { path: '/track', page: page(() => import('./features/checkout/TrackPage')) },
  { path: '/privacy', page: page(() => import('./features/info/Privacy')) },
  { path: '/terms', page: page(() => import('./features/info/Terms')) },
  { path: '/demo', page: page(() => import('./features/info/DemoHub')) },
  { path: '/demo/account/:tab?', page: page(() => import('./features/account/AccountPage')) },
  { path: '/demo/admin/:tab?/:id?', page: page(() => import('./features/admin/DemoAdmin')) },
  ...(__DEMO__ ? [] : [{ path: '/admin/:tab?/:id?', page: page(() => import('./features/admin/ProductionAdmin')) }]),
];
const NotFound = page(() => import('./features/info/NotFound'));

export function routeFor(path: string, parser: Parameters<typeof matchRoute>[0]) { return ROUTES.find((r) => matchRoute(parser, r.path, path)[0])?.page ?? NotFound; }

/** Sits inside the Suspense boundary, so it runs only after the page around it is hydrated. */
function Start() { const { start } = useShop(); useEffect(start, [start]); return null; }

export function App({ snapshot, ssrPath, api }: { snapshot?: PublicSnapshot; ssrPath?: string; api?: ShopApi }) {
  return <Router ssrPath={ssrPath} {...(IS_DEMO_BUILD ? { hrefs: useHashPath.hrefs, ...(ssrPath ? {} : { hook: useHashPath }) } : {})}><ShopProvider initial={snapshot} api={api}>
    <Suspense fallback={<div className="page-load"><Loader /></div>}><Switch>{ROUTES.map((r) => <Route key={r.path} path={r.path}>{(params) => <r.page params={params as Record<string, string | undefined>} />}</Route>)}<Route>{() => <NotFound params={{}} />}</Route></Switch><Start /></Suspense>
  </ShopProvider></Router>;
}
