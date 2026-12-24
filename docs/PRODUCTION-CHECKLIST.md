# What the shop still needs before it sells

Nothing below was invented on the site. Where something is missing, customers read a neutral sentence ("we tell you when we confirm") or the item stays hidden.

## Only you can decide or provide

| Item | Today | Where to set it |
| --- | --- | --- |
| Hosting and domain | Not chosen. The covers have an empty line for the web address | `docs/DEPLOYMENT.md` |
| Administrator account | None exists, on purpose | `npm run admin:create` |
| Official e-mail | No verified address in the project files. Hidden from customers | Dashboard, الإعدادات |
| Delivery fee, free delivery, delay | Unknown. Not added to any total | Dashboard, الإعدادات: enter the fee, then tick "المصاريف مأكّدة" |
| Payment method | Unknown. Customers read that it is agreed at confirmation | Dashboard, الإعدادات |
| Printed stock | Unknown. No stock claim anywhere | Hide a book in the dashboard if it is not printed |
| Terms of sale | No text. The page and its link stay hidden until you add one | Dashboard, النصوص |
| Privacy page | Describes what the software really does | Have it reviewed, and ask the INPDP (the Tunisian data-protection authority) what you must declare as an online seller |
| ISBN | Not assigned. Absent from the site | Add it to `shared/seed/books.ts` and the structured data in `src/lib/seo.ts` once you have it |
| Customer reviews | None. The section says so | Dashboard, الآراء: add real ones, with the reader's permission |

## Decisions already made for you, all editable

- **The 48-hour offer pauses for 24 hours between rounds.** Bundle prices apply only while it runs, so the countdown is true. Change the pause, make it continuous, or sell bundles all the time: الحملات and الباقات.
- **First round:** Tuesday 22 December 2026, 20:00, to Thursday 24 December, 20:00.
- **Bundles:** 2 for 54 DT, 3 for 75 DT, 5 for 119 DT, 10 for 219 DT, any mix, the same book twice allowed. Other quantities get the cheapest combination. Nine books cost 223 DT, so ten are cheaper, and the cart says so.

## Not included, needs an outside service

- Online card payment, a carrier's tracking, SMS or e-mail messages, visitor statistics. The places to connect them: `placeOrder` and `notify` in `server/app.ts`, and `src/lib/analytics.ts`.
- New orders wait in `/admin`. Connect `ORDER_WEBHOOK_URL` if you want to be told at once.

## Before the first real order

1. Set `PUBLIC_ORIGIN` and `TRUST_PROXY`, open the site on your phone over https.
2. Place an order, find it in `/admin`, move it to "مؤكّدة", follow it on `/track`, then cancel it and erase its details.
3. Run `npm run backup`, schedule it daily, and restore one copy as a test.
4. Read every page of the shop once on a phone. You are the last editor.
