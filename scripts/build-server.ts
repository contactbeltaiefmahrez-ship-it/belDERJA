import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

await build({ entryPoints: { index: 'server/index.ts', 'create-admin': 'server/create-admin.ts', backup: 'server/backup.ts' }, outdir: 'dist/server', bundle: true, platform: 'node', format: 'esm', target: 'node22', sourcemap: true, banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" }, logLevel: 'info' });
fs.writeFileSync('dist/package.json', JSON.stringify({ type: 'module', private: true }));
// precompressed assets: the server never spends CPU on them
for (const f of fs.readdirSync('dist/client/assets')) if (/\.(js|css)$/.test(f)) { const p = path.join('dist/client/assets', f), b = fs.readFileSync(p); fs.writeFileSync(p + '.br', zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } })); fs.writeFileSync(p + '.gz', zlib.gzipSync(b, { level: 9 })); }
