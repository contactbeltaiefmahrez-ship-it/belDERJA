import path from 'node:path';

const int = (v: string | undefined, d: number) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : d; };
/** Everything configurable comes from the environment. No secret has a default value. */
export function readConfig(env: NodeJS.ProcessEnv = process.env, root = process.cwd()) {
  const origin = (env.PUBLIC_ORIGIN ?? '').replace(/\/$/, '');
  return {
    port: int(env.PORT, 8787), host: env.HOST ?? '0.0.0.0', origin, secure: origin.startsWith('https://'),
    dataDir: path.resolve(root, env.DATA_DIR ?? 'data'), distDir: path.resolve(root, env.DIST_DIR ?? 'dist'), /** How many reverse proxies stand in front of this server. */ proxies: int(env.TRUST_PROXY, 0),
    sessionHours: int(env.SESSION_HOURS, 12), webhookUrl: env.ORDER_WEBHOOK_URL || null, webhookSecret: env.ORDER_WEBHOOK_SECRET || null,
  };
}
export type Config = ReturnType<typeof readConfig>;
