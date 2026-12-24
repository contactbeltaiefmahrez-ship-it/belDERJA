# belDERJA بالدارجة: bookstore website

The online shop of belDERJA, publisher of practical printed books in Tunisian Derja. Ten real books, a live 3D library, a cart and guest checkout, campaigns and bundles, and an administration.

## Two builds from one source

| | Demo | Production |
| --- | --- | --- |
| Command | `npm run build:demo` | `npm run build` then `npm start` |
| What it is | A static site, `dist/demo`, that runs from any folder | A Node server with a database, `dist/` |
| Orders | Saved in the visitor's own browser. Nobody receives them | Checked, priced and stored on the server |
| Customer account | `#demo--account`, a fictional customer | `/demo/account`, the same fiction |
| Administration | `#demo--admin`, open, fictional orders | `/admin`, name and password. `/demo/admin` stays a sandbox |
| Reviews | Placeholders marked "DEMO — NOT A VERIFIED CUSTOMER REVIEW" | Only reviews added and approved in `/admin`. The server refuses demo ones |

## Start

You need Node 22.13 or later.

```bash
npm install
npm run dev:server   # API on http://localhost:8787
npm run dev          # site on http://localhost:5173, in a second terminal
```

Run it as it will run online:

```bash
npm run build
npm run admin:create # asks for a name and a password of 12 characters or more
npm start            # http://localhost:8787, administration on /admin
```

Going online: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). What the shop still needs from you: [docs/PRODUCTION-CHECKLIST.md](docs/PRODUCTION-CHECKLIST.md).

## Tests

```bash
npm test             # prices, campaigns, validation, server and access rules
npm run build && npm run build:demo && npm run test:e2e
```

The browser suite opens both builds in Chrome and writes [docs/TEST-REPORT.md](docs/TEST-REPORT.md). Set `CHROME=/path/to/chrome` if Chrome is somewhere else.

## Where things are

```
shared/      Rules used by the browser, the demo and the server alike: types, prices, campaigns, validation, orders
shared/seed/ The ten books, collections, bundles, first campaign, texts, demo data
server/      API, sign-in, database, page rendering
src/three/   3D: engine, book model, home scene, product viewer
src/features/ Pages: home, books, checkout, account, admin, info
src/components/, src/lib/, src/styles/
public/      Covers, spines, sample pages, rendered scenes, fonts, logos
scripts/     How the images were made, and build steps
tests/       Unit, server and browser tests
```

## How the important parts work

**Prices.** `shared/pricing.ts` is the only place that computes a price. Each copy counts once, the cheapest valid mix of bundles and discounts wins, and discounts never stack. The browser shows the result, and the server computes it again before it accepts an order. If the two differ, the customer sees the new total and confirms again.

**Campaigns.** A campaign is a start time, a duration and, if it repeats, a pause between rounds. The end is computed from those stored values and the server's clock, so refreshing never restarts the countdown. When a round ends, the normal price is back in the same second, in the cart, at checkout and on the server.

**3D.** Ordinary page elements decide where every book stands, so the scene follows the scroll in both directions, and all text, prices and buttons work without it. Phones with little memory, data saver and reduced motion get the rendered still pictures instead. The scene stops when it is off screen and lowers its own resolution on slow devices.

**Content.** `shared/seed/books.ts` was written from the final PDFs. Sources and checks: [docs/DATA-SOURCES.md](docs/DATA-SOURCES.md). In production, the first start copies the seed into the database. From then on the dashboard is the source.

## Choices worth knowing

- Vite, React 19 and TypeScript, with plain three.js and plain CSS. No GSAP, Framer Motion, React Three Fiber or Tailwind: the scene is a function of the scroll position and needs none of them, which keeps the first load small.
- The database is SQLite, built into Node. One file to back up, no service to rent.
- `src/lib/analytics.ts` has every event ready (page, product, cart, checkout, purchase, campaign) and sends nothing until you connect a service.

Fonts: Kufam and IBM Plex Sans Arabic, both under the SIL Open Font License (`public/fonts`). List of districts: transcribed from github.com/marwein/tunisia.
