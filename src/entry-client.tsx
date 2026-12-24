import { createRoot, hydrateRoot } from 'react-dom/client';
import { parse } from 'regexparam';
import { App, routeFor } from './App';
import { demoNow } from './lib/demoApi';
import { IS_DEMO_BUILD } from './lib/env';
import './styles/base.css'; import './styles/site.css'; import './styles/pages.css';

const root = document.getElementById('root')!; const snapshot = (() => { const el = document.getElementById('snapshot'); try { return el?.textContent ? JSON.parse(el.textContent) : undefined; } catch { return undefined; } })();
const path = IS_DEMO_BUILD ? '/' + decodeURIComponent(location.hash.slice(1)).replace(/^home$/, '').replace(/--/g, '/') : location.pathname;
// Prerendered markup is reused only when it belongs to this address; otherwise the page starts from the current data
void routeFor(path, parse as never).load().then(() => {
  if (root.dataset.path === path && root.firstElementChild) return void hydrateRoot(root, <App snapshot={snapshot} />);
  root.textContent = ''; createRoot(root).render(<App snapshot={IS_DEMO_BUILD ? demoNow() : snapshot} />);
});
