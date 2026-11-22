# Catalog Event-Refresh Integration Report

Date: 2026-11-22
Branch: `feat/homepage-visual-corrections`
Base HEAD: `3e31239a9c41f41449e6de5dd052995dc50b420f`

## Integration and correction status

Selective SSE refresh is integrated on the feature branch. The independent review findings have been corrected:

- `useResource` reloads when its resource topic changes even if its key remains the same. The effect aborts the prior request, and aborted requests cannot write stale values, errors, or completion state.
- Each EventSource callback is bound to its own captured source. Callbacks from a closed/replaced source are ignored and cannot close the replacement or schedule another retry.
- React-level tests now cover real loader invocation counts, resource-only changes, request cancellation/stale results, two subscribers sharing one stream, final-subscriber cleanup, and repeated StrictMode-style setup/cleanup cycles.
- The retry policy remains unlimited, with exponential backoff capped at 60 seconds. Retries occur at most once per minute after the cap and stop when the final subscriber unsubscribes; pending timers are cleared on cleanup.

## Changed files

- `src/api/catalogEvents.js`
- `src/hooks.js`
- `src/pages/ProductPage.jsx`
- `src/pages/ProductsPage.jsx`
- `test/catalog_events.test.mjs`
- `test/hooks_resource.test.mjs`
- `package.json`
- `package-lock.json`
- `docs/redesign-review/catalog-event-refresh-integration-report.md`
- `docs/redesign-review/catalog-event-refresh-correction-report.md`

`react-test-renderer` 18.3.1 was added as a development-only dependency to exercise the real React hook without introducing a DOM stack. The protected integration review, independent review, homepage, Shop, artwork, API parameters, and preview restrictions were not changed.

## Resource mapping audit

- Homepage uses `home-products`, `home-categories`, `home-brands`, and `home-collections`, which map to their corresponding catalog topics.
- Shop passes `categories` for the category loader and `products` for product search/results.
- Product detail passes `products` for the product loader.
- No other `useResource` callers exist.

## Backend contract and live verification limits

API source/docs at commits `c770af9`/`dc83ccd` document and implement `GET /events/catalog`: initial `catalog.resync`, `catalog.changed` invalidation frames containing only allowlisted resource names and an opaque ID, 25-second comment heartbeats, disconnect cleanup, and no event replay. Successful JSON mutations to allowlisted public catalog/help/settings paths publish invalidations; private order/customer/payment/proof topics are excluded.

The earlier read-only live checks recorded in this report's prior revision observed HTTP 200 from health, products, and `/events/catalog`, including the initial resync frame. This correction did not mutate staging or production. No live `catalog.changed` frame was triggered, and the deployed API commit is not independently identified by health; deployed-revision parity remains unverified.

## Verification

- Focused catalog and resource lifecycle tests: **12 passed, 0 failed** (`node --test test/catalog_events.test.mjs test/hooks_resource.test.mjs`).
- Full storefront suite: **63 passed, 0 failed, 0 skipped** (`npm test`).
- Staging build: **passed** (`npm run build`) with `YOMART_BUILD_ENV=staging`, API/expected API origin `https://yomart-api.onrender.com`, and expected site origin `https://yomart.onrender.com`. The final validated artifact is in `/tmp/yomart-web-event-refresh-staging-final2-20261122` and includes staging noindex behavior.
- `git diff --check`: passed.
- No browser screenshots were regenerated. The code diff is confined to resource refresh behavior and topic arguments; homepage and Shop markup/styles were not edited. Existing homepage and Shop tests pass in the full suite.
- The React renderer exercises hook effects but is not a browser. Repeated StrictMode-style mount/cleanup cycles are covered; automatic development effect replay under browser StrictMode was not independently exercised.

## Remaining limitations

- The temporary recovery directory `/tmp/yomart-web-recovery-20261120-164502/` and its manifest/bundle remain unavailable. Source commit `15f9271a40f40f0e7a0ec23ad616cc224a8c730e` is still Git-reachable from local and remote `main`.
- Live stream mutation delivery and deployed API revision parity still require deployment evidence or an approved non-production mutation check.
- At the time this integration report was prepared, no files were staged or committed. No push, merge, deploy, or data mutation occurred; commit status is recorded in the delivery summary.
