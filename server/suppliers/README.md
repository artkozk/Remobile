# Public supplier integration

Only read-only public GET searches are implemented. No account cookies, credentials, cart writes, checkout submissions, or payments are used.

`GET /api/suppliers?q=<model>&supplier=all|smart48|liberti&component=<serviceId>&detail=<optional text>` returns normalized query spelling, public offers, a capture time, per-provider errors, and pagination metadata. A supported component contributes a fixed Russian term to the supplier query **before** pagination. Thus housing searches request `iphone 13 задняя крышка` rather than filtering the first pages of a broad battery/accessory-heavy `iphone 13` result. `searchQuery` records the actual query; each offer carries that exact value in `query` for later server verification.

English and Russian colour tokens in `detail` are retained as `detailQuery` but omitted from the supplier query, so a `green` filter does not hide a product named «зелёный». The client compares these synonyms against the returned names. Other detail text contributes to `detailSearchQuery`. Component IDs and iPhone/Samsung explicit model variants are checked; a broad result cannot silently substitute a different component, Pro/Mini/A52s/Ultra, or an explicitly incompatible 4G/5G version. Supplier quality descriptions remain claims in product names, not a guarantee of authenticity.

Interactive previews check one page. The nightly refresh checks up to three pages per query. The full search checks up to 20 pages on demand. Requests are limited to 3 MB. The memory cache coalesces simultaneous requests and the SQLite snapshots keep results available across restarts. `completeSearch` refers to the pages for one query.

Smart-48 uses its observed OpenCart search route `https://smart-48.ru/index.php?route=product/search&search=...`, including `page` for pagination. Price is the public displayed price. Availability text is preserved; colored quantity markers are **not** interpreted as an exact stock count. Exact stock remains null.

Liberti uses `https://liberti.ru/search/?q=...` with the `PAGEN_2` parameter and the site's public Lipetsk location preference. When the response confirms Lipetsk, the parser uses its labelled wholesale price and retains regional stock. If the selection is unavailable, it uses the labelled retail price and omits the Lipetsk designation. Smart-48 publishes retail prices to visitors.

The server's `remobile-supplier-refresh.timer` runs at 03:00 Moscow time. It prioritizes active order models and recently searched models, up to 24 model and repair-type pairs per run. Cached previews show the time of their last check. A live check is available from the repair price screen, and adding a supplier offer to procurement requires revalidation.

Supplier identifiers, source URLs, and server-parsed prices are bound together in the quote. `resolvePublicOffer({query,supplierId,offerId})` resolves only a current server search/cache result that explicitly says it is in stock. When adding a part, the workspace must call this resolver and materialize its returned offer. Never persist a client-supplied price as a verified supplier quote.

`orderSupported` is false. A draft consolidated procurement basket can be assembled; the interface must not mark a supplier order sent merely because a draft was saved or exported. Account integration requires a verified supported session/price source, the selected warehouse/city, an agreed order-submit mechanism with idempotency, a provider order ID, and mapped confirmation/rejection statuses. Manager review, stock reservation, and shipment are separate events.

Official references used in research:

- Smart-48 public pricing and discounts: https://smart-48.ru/ceny-i-skidki
- Smart-48 delivery/payment: https://smart-48.ru/dostavka-i-oplata
- Liberti purchasing procedure: https://liberti.ru/about/kak-kupit/
- Liberti price list request: https://liberti.ru/about/zapros-prays-lista/
- Liberti Lipetsk branch: https://liberti.ru/kontakty/lipetsk/

The Smart-48 pure HTML parser was adapted from the existing local repair-desk implementation. The donor checkout is unchanged. Fixtures in tests are synthetic public-format examples and contain no customer records.
