/** Creates an administrator, or changes the password of an existing one. The password is typed here or read from ADMIN_PASSWORD; it is never stored in clear. */
import path from 'node:path';
import readline from 'node:readline/promises';
import { readConfig } from './config.ts';
import { Store } from './db.ts';
import { Auth } from './auth.ts';

const cfg = readConfig(); const auth = new Auth(new Store(path.join(cfg.dataDir, 'belderja.db')), cfg.sessionHours); const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const name = (process.env.ADMIN_USER ?? await rl.question('User name: ')).trim(); const pw = process.env.ADMIN_PASSWORD ?? await rl.question('Password (12 characters or more, visible while you type): '); rl.close();
const bad = !/^[\w.@-]{3,60}$/.test(name) ? 'The user name needs 3 to 60 letters, digits or . _ @ -' : auth.passwordProblem(pw); if (bad) { console.error(bad); process.exit(1); }
await auth.setUser(name, pw); console.log(`Administrator "${name}" is ready. Sign in at /admin`); process.exit(0);
