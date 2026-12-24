# Where the book information comes from

Source of truth: the final print files of the ten books, in the belDERJA production package of December 2026. The site adds nothing that is not in them.

| On the site | Source | Check |
| --- | --- | --- |
| Titles, subtitles, collection, code, author | Covers and title pages | Read on each file |
| 160 pages, A5 (148 × 210 mm), colour inside, 10 mm spine | Print PDFs | Page count and trim box of all ten |
| Chapters, sections and page numbers (214 entries) | Tables of contents | Each title searched on its stated page. The few misses were extraction errors, read by eye |
| Excerpts (10) and definitions (3) | Inside pages | Found word for word on the stated page |
| "10 chapters, 24 recipes, 23 exercises…" | Tables of contents and appendices | Counted |
| Sample pages (8 per book) and one figure per book | Print PDFs, cropped to the trim | Automatic |
| Covers, spines and backs | Print cover files | Compared with the print PDFs, see below |

## Covers

`scripts/make_covers.py` renders each printed cover and hides two unfinished placeholders: the "ISBN / BARCODE" box and the "www.____.tn" line. Everything else is the print artwork. The script compares the result with the print PDF and stops if any other area differs. Every 3D book, rendered scene and share image uses these files.

## Written for the site

- Sales texts: pitch, problem, who it is for. They describe what the books contain.
- The standard-Arabic side of the "same idea" comparison. It is presented as a comparison, not as a quotation.
- Four starting ideas for bundles. They are suggestions, not products.

## Fictional, demo only

`shared/seed/demo.ts`: 34 orders, one customer, reviews and extra campaigns. The production server neither loads nor accepts them.

## Places

The 24 governorates and their districts are suggestions in the address form, transcribed into Arabic from an open list (github.com/marwein/tunisia). Customers can type any district. Have someone check the spellings before launch.
