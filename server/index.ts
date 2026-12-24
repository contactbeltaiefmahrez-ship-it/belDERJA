import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { serve } from '@hono/node-server';
import { readConfig } from './config.ts';
import { Store } from './db.ts';
import { createApp } from './app.ts';

const cfg = readConfig(); const store = new Store(path.join(cfg.dataDir, 'belderja.db')); const ssr = path.join(cfg.distDir, 'ssr', 'entry-server.js');
const render = fs.existsSync(ssr) ? (await import(pathToFileURL(ssr).href)).render : undefined; const { app } = createApp(cfg, store, { render });
const server = serve({ fetch: app.fetch, port: cfg.port, hostname: cfg.host }, (i) => { console.log(`belDERJA listening on http://localhost:${i.port}`); if (!cfg.origin) console.warn('PUBLIC_ORIGIN is not set: set it to the real https address before going live.'); if (!store.db.prepare('SELECT 1 FROM users LIMIT 1').get()) console.warn('No administrator yet: run `npm run admin:create`.'); });
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => { server.close(() => { store.db.close(); process.exit(0); }); setTimeout(() => process.exit(0), 5000).unref(); });
