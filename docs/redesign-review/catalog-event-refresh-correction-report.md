# Catalog Event-Refresh Independent Review Corrections

Date: 2026-11-22
Branch: `feat/homepage-visual-corrections`
Base: `3e31239a9c41f41449e6de5dd052995dc50b420f`

## Corrections and tests

| Review finding | Correction | Regression evidence |
|---|---|---|
| Resource-only changes did not reload when the key was unchanged. | Added `resource` to the `useResource` request effect dependencies. The prior request cleanup aborts it; `runResourceRequest` suppresses any late success/error/finally updates. | `changing only the resource reloads with the new loader, aborts the old request, and ignores its late result` mounts the real hook, keeps the key constant, changes the resource, and asserts loader calls, abort state, and final value. |
| A delayed callback from an old EventSource could close a replacement. | Every connection callback captures its `eventSource` and checks that it is still the active source before changing state, notifying listeners, or scheduling a retry. | `closed EventSource callbacks cannot close or reschedule over a replacement source` opens A, replaces it with B, emits delayed error and resync from A, then asserts B stays active and no retry is scheduled. |
| Tests did not exercise actual hook loader counts or races. | Added the smallest React hook test harness using development-only `react-test-renderer` 18.3.1. | `useResource invalidates only matching topics and refreshes on resync` asserts actual loader calls for initial load, unrelated topic, matching topic, and resync. Resource-change test verifies stale-result protection. |
| Shared-subscriber/repeated cleanup coverage was incomplete. | Added overlapping subscriber, final unmount, repeated setup/cleanup, and pending retry cleanup checks. | `two React subscribers share a stream; removing one preserves the other and final cleanup clears all resources` and `StrictMode-style mount, cleanup, and repeated subscription cycles leave no listeners or timers`. |
| Retry policy lacked explicit cleanup/limit evidence. | Retained unlimited retry with a capped exponential delay; source comments document the 60-second maximum interval and final-unsubscribe stop condition. | `retry frequency caps at 60 seconds and final unsubscribe cancels the pending retry` verifies delays `2, 4, 8, 16, 32, 60, 60` seconds, continued retry beyond the cap, and timer cancellation on unsubscribe. |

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

No homepage or Shop styling/markup, API request parameters, preview-mode behavior, authentication, cart, checkout, orders, or main-branch refs were changed. Existing integration review documents were preserved.

## Validation

- Focused catalog event/resource tests: **12 passed, 0 failed**.
- Full test suite (`npm test`): **63 passed, 0 failed, 0 skipped**.
- Staging build: **passed** with the existing staging build validation and noindex output. Final artifact: `/tmp/yomart-web-event-refresh-staging-final2-20261122`.
- `git diff --check`: **passed**.
- No database writes, provider operations, commits, pushes, merges, or deployments were performed.

## Remaining limitations

- Live `catalog.changed` delivery was not generated because this task forbids mutating production or staging data. The live endpoint's initial resync and source contract were documented in the integration report; deployed commit parity remains unknown.
- `react-test-renderer` exercises the actual hook/effect lifecycle but does not run a real browser. Browser EventSource behavior is simulated deterministically. The repeated StrictMode-style setup/cleanup cycles are explicit; this renderer did not automatically replay effects under `<React.StrictMode>` in its concurrent development-mode check, so a browser's exact StrictMode replay is not claimed as verified.
- The retry policy intentionally has no terminal attempt cap. It retries at no more than once per minute while subscribers remain and stops on final cleanup.
