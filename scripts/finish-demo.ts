/** Static demo: writes the home page into index.html, so text and prices are visible before any script runs. */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { demoSnapshot } from '../shared/seed/demo.ts';

const out = path.resolve('dist/demo'); const { render } = await import(pathToFileURL(path.resolve('dist/demo-ssr/entry-server.js')).href); const snap = demoSnapshot(Date.now()); const r = await render('/', snap, 'https://belderja.tn');
const head = ['<title>belDERJA بالدارجة</title>', '<meta name="claude:search" content="Demo of the belDERJA online bookshop: ten printed practical books in Tunisian Derja, shown as interactive 3D books. Includes catalogue, book pages, bundle offers, cart, checkout, a sample customer account and a sample admin dashboard. All orders and customers in it are fictional.">', `<meta name="description" content="${/name="description" content="([^"]*)"/.exec(r.head)?.[1] ?? ''}">`, '<meta name="robots" content="noindex">'].join('\n    ');
const f = path.join(out, 'index.html'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/<!--head-->[\s\S]*?<!--\/head-->/, () => head).replace('<div id="root"><!--app--></div>', () => `<div id="root" data-path="/">${r.html}</div>`).replace('<!--state-->', () => `<script type="application/json" id="snapshot">${JSON.stringify(snap).replace(/</g, '\\u003c')}</script>`));
// share images and sitemap belong to the public site, not to the preview
for (const x of fs.readdirSync(path.join(out, 'scenes'))) if (/^og.*\.jpg$/.test(x)) fs.rmSync(path.join(out, 'scenes', x)); fs.rmSync(path.resolve('dist/demo-ssr'), { recursive: true, force: true });
const files = fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()); const size = files.reduce((s, d) => s + fs.statSync(path.join(d.parentPath, d.name)).size, 0); console.log(`demo ready: ${files.length} files, ${(size / 1048576).toFixed(1)} MB`);
