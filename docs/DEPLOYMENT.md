# Putting the shop online

The production build is one Node process and one database file. It needs a server that keeps files between restarts: a VPS, or a hosting platform with a persistent disk. A purely static host can only run the demo.

## With Docker

```bash
docker build -t belderja .
docker run -d --name belderja --restart unless-stopped \
  -p 127.0.0.1:8787:8787 -v belderja-data:/data \
  -e PUBLIC_ORIGIN=https://your-domain -e TRUST_PROXY=1 belderja
docker exec -it belderja node dist/server/create-admin.js
```

## Without Docker

```bash
npm ci && npm run build
cp .env.example .env    # fill in PUBLIC_ORIGIN, DATA_DIR and TRUST_PROXY
node --env-file=.env dist/server/create-admin.js
node --env-file=.env dist/server/index.js
```

Only `dist/` is needed at run time. Use systemd or pm2 to keep the process running.

## https

Put nginx, Caddy or your platform's proxy in front. The shortest complete example, a `Caddyfile`:

```
your-domain {
  reverse_proxy 127.0.0.1:8787
}
```

Then check these two settings, because orders depend on them:

- `PUBLIC_ORIGIN` must be exactly the address customers see. With another value, the server refuses orders as foreign requests.
- `TRUST_PROXY` must be the number of proxies in front (1 for the example above). Left at 0 behind a proxy, all customers share one limit of 10 orders in 10 minutes. The server prints a warning when it notices this.

## Settings

| Variable | Meaning | Default |
| --- | --- | --- |
| `PUBLIC_ORIGIN` | Public https address, no slash at the end | the address of each request |
| `PORT`, `HOST` | Where the server listens | `8787`, `0.0.0.0` |
| `DATA_DIR` | Folder of `belderja.db` | `./data` |
| `TRUST_PROXY` | Number of proxies in front | `0` |
| `SESSION_HOURS` | Length of an administrator session | `12` |
| `ORDER_WEBHOOK_URL`, `ORDER_WEBHOOK_SECRET` | Notification of new orders | none |

## Administrators

`create-admin` creates an administrator or changes a password, and closes that person's open sessions. There is no default account. Six wrong passwords block an address for a quarter of an hour.

## Hearing about new orders

Orders appear in `/admin`. To be told at once, set `ORDER_WEBHOOK_URL`: each new order is sent there as JSON, `{ "type": "order.created", "order": { … } }`. With a secret, the header `X-Belderja-Signature` holds the HMAC-SHA256 of the body in hexadecimal. A failed delivery is logged and never blocks the order. The message contains a customer's name, phone and address, so send it only to a service you trust.

## Backups

```bash
npm run backup              # writes data/backups/belderja-<date>.db while the shop runs
npm run backup -- /mnt/usb  # or to another folder
```

Run it every day from cron and keep a copy on another machine. To restore: stop the server, replace `belderja.db`, delete `belderja.db-wal` and `belderja.db-shm`, start again.

## Updating

Pull the new code, run `npm ci && npm run build`, restart. The database stays. Texts, prices and books changed in the dashboard are not overwritten by the seed.

## Analytics

`src/lib/analytics.ts` receives `page_view`, `product_view`, `add_to_cart`, `begin_checkout`, `purchase` and `campaign_view`. Send them to your service in the one function there, add its address to `connectSrc` and `scriptSrc` in `server/app.ts`, and mention it on the privacy page.
