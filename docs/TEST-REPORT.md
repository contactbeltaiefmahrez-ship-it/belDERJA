# Browser test report

Run on 2026-12-22 20:54 UTC with headless Chrome on the two production builds.

**45 passed, 0 failed.** Unit and server tests: `npm test`.

## Navigation

| Result | Check | Detail |
| --- | --- | --- |
| pass | header, hero and footer links lead somewhere real | 22 addresses crawled |
| pass | menu buttons scroll to their sections, from home and from another page |  |
| pass | mobile menu opens, traps focus, closes with Escape |  |

## Books

| Result | Check | Detail |
| --- | --- | --- |
| pass | catalogue shows the ten exact titles at 29 DT with their covers |  |
| pass | every book page has its cover, collection, chapters, pages, excerpt and price |  |
| pass | sample pages open large, move and close with the keyboard |  |

## 3D

| Result | Check | Detail |
| --- | --- | --- |
| pass | living library starts, books land on the pile, worlds follow the scroll | hero 3443, world 3045 opaque samples |
| pass | book viewer turns, opens and leafs through real pages |  |
| pass | reduced motion gets still pictures and every piece of information |  |

## Cart

| Result | Check | Detail |
| --- | --- | --- |
| pass | add, change, remove, and keep the cart after a refresh |  |
| pass | bundle prices apply by themselves for 1 to 10 books |  |
| pass | bundle builder: ideas, free choice, live price, add to cart |  |

## Checkout

| Result | Check | Detail |
| --- | --- | --- |
| pass | names every missing or wrong field, checks the phone, then confirms | BD-261223-ZBZ66 |
| pass | an order can be followed with its reference and phone only |  |
| pass | a price that changes during checkout is shown before the order is taken |  |

## Campaigns

| Result | Check | Detail |
| --- | --- | --- |
| pass | countdown follows the stored deadline and a refresh never restarts it |  |
| pass | price goes back to normal at the deadline and returns with the next round |  |
| pass | pausing in the dashboard stops the offer; restarting opens a full 48 hours |  |

## Customer demo

| Result | Check | Detail |
| --- | --- | --- |
| pass | orders, status, books, addresses and profile open without login |  |

## Admin demo

| Result | Check | Detail |
| --- | --- | --- |
| pass | overview figures match the demo orders and are labelled as demo |  |
| pass | editing a book changes the shop: title, price, visibility |  |
| pass | a new cover image can be uploaded and removed |  |
| pass | a new bundle is sold at its price |  |
| pass | a ready-made pack appears in the shop and sells at its own price |  |
| pass | campaign editor: overlapping discount, best price wins, preview shows the end |  |
| pass | orders: search, filter, status, private note, CSV export | BD-261223-RGK23, 3 rows exported |
| pass | a customer can be erased from a closed order |  |
| pass | reviews: add, approve, hide, delete, always marked as demo |  |
| pass | website texts and settings reach the shop, and reset restores everything |  |
| pass | demo data lives under its own keys and never calls an API |  |

## WhatsApp

| Result | Check | Detail |
| --- | --- | --- |
| pass | right number, visible, clear of the main controls at 390px |  |
| pass | right number, visible, clear of the main controls at 1366px |  |

## Layout

| Result | Check | Detail |
| --- | --- | --- |
| pass | no sideways scrolling and no clipped text at 340px |  |
| pass | no sideways scrolling and no clipped text at 390px |  |
| pass | no sideways scrolling and no clipped text at 768px |  |
| pass | no sideways scrolling and no clipped text at 1024px |  |
| pass | no sideways scrolling and no clipped text at 1366px |  |
| pass | no sideways scrolling and no clipped text at 1920px |  |

## Accessibility

| Result | Check | Detail |
| --- | --- | --- |
| pass | automatic audit (axe, WCAG 2 A and AA) at 390px | 13 pages |
| pass | automatic audit (axe, WCAG 2 A and AA) at 1366px | 13 pages |
| pass | the whole purchase works with the keyboard alone |  |

## Production server

| Result | Check | Detail |
| --- | --- | --- |
| pass | pages arrive already written, with metadata and structured data |  |
| pass | a real order reaches the database and the protected dashboard | BD-261222-W2SVY |
| pass | the demo dashboard cannot touch production data |  |

## Speed

| Result | Check | Detail |
| --- | --- | --- |
| pass | home on a slow phone (4x CPU, 1.6 Mbit/s, 150 ms) | FCP 1.2 s, LCP 2.2 s, CLS 0.001, 543 KB before scrolling |
