/** Copies the live database into one dated file, safely, while the shop keeps running. Usage: npm run backup [-- folder] */
import fs from 'node:fs';
import path from 'node:path';
import { readConfig } from './config.ts';
import { Store } from './db.ts';

const cfg = readConfig(); const source = path.join(cfg.dataDir, 'belderja.db'); if (!fs.existsSync(source)) { console.error(`No database at ${source}`); process.exit(1); }
const dir = path.resolve(process.argv[2] ?? path.join(cfg.dataDir, 'backups')); fs.mkdirSync(dir, { recursive: true }); const file = path.join(dir, `belderja-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.db`);
const store = new Store(source); store.db.prepare('VACUUM INTO ?').run(file); store.db.close(); console.log(`Backup written: ${file} (${Math.round(fs.statSync(file).size / 1024)} KB)`);
