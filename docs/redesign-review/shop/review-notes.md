# Shop page reference reconstruction review

## Floating smartphone hero update — 2026-12-07

The Shop hero now uses a dedicated decorative artwork asset, `public/shop-floating-phone-hero.webp` (896×219). It is a hero-only crop from the owner-provided `YoMart Premium Tech Shop Interface.png` reference (source dimensions 1536×1024; crop bounds x=640..1536, y=110..329). The crop retains the angled phone, visible rear camera system, reflective metallic edges, and silver sweep while excluding the surrounding page UI and text. It is not used as a catalog record or product-card image. The image has empty alt text inside an `aria-hidden` hero artwork wrapper.

The Shop page's duplicate CSS silver ellipse is hidden so the reference artwork supplies the metallic composition. A slow float animation is retained, with reduced-motion support. The Deals route keeps its catalog-backed hero image and its existing responsive positioning; the Shop-specific decorative image does not replace catalog imagery or change API data.

Four fresh screenshots are in `floating-phone-review/`:

- `shop-1440x1000.png`
- `shop-1280x900.png`
- `shop-390x844.png`
- `shop-360x800.png`

The 1440×1000 and mobile captures were visually inspected. The right-side hero artwork now matches the reference's floating, diagonal rear-camera composition, without a standalone card boundary. Mobile uses a right-focused crop; the heading and Shop description stay legible in the dark left region. The API catalog was still in its loading state at the five-second screenshot capture point, so those screenshots do not verify rendered product cards or live catalog availability.

After the first mobile inspection, the crop was shifted farther toward the phone's right side. The final 390×844 and 360×800 captures show the camera array in the right-side hero region, with the Shop title and supporting copy remaining readable to its left.

Validation for this update: `npm test` passed (78 tests), the guarded staging build passed, and `git diff --check` passed. The focused Shop test verifies the WebP asset, decorative Shop hero usage, preserved Deals image path, and responsive artwork treatment.

## Current pass

The Shop route now has the approved reference's dark editorial structure: a narrow right-aligned tagline, black navigation with the existing YoMart identity and working destinations, a full-width Shop introduction, desktop category sidebar, catalog-backed feature link, results controls, and an image-led product grid. The search button on this route uses a search icon while keeping the existing form submission behavior. Other routes retain their existing header treatment.

Catalog values remain real. The public API returned 8 products and 4 categories during this capture. It does not provide category product counts, so none are displayed. Search, category filtering, sort, grid/list controls, and product-detail links remain in the existing React page. Preview restrictions are unchanged: prices without confirmed amounts read “Price to be confirmed,” and cart/checkout remain unavailable under the existing preview rules.

## Reference limitation

The Shop hero now reproduces the approved reference composition with a decorative crop, independently of the catalog. Catalog cards continue to use actual API product imagery. The remaining reference differences concern the live catalog's smaller number of products and categories, not the hero artwork.

The reference also contains illustrative category totals and a 247-product total. Those values are not in the API response and were not copied. The sidebar reflects the 4 API categories without fabricated counts. The sidebar feature tile links to the actual featured catalog product rather than claiming a discount or promotion.

## Screenshots

Earlier Chromium screenshots with public catalog responses rendered:

- `reconstruction-desktop-1536x1024.png` — 1536×1024 desktop.
- `reconstruction-desktop-1280x900.png` — 1280×900 desktop.
- `reconstruction-tablet-768x1024.png` — 768×1024 tablet.
- `reconstruction-mobile-390x844.png` — 390×844 mobile.
- `reconstruction-mobile-360x800.png` — 360×800 narrow mobile.

The document width matched the viewport at tablet and both mobile sizes. The desktop document width was 15 CSS pixels narrower than the viewport because of the vertical scrollbar; it did not overflow horizontally. Product images loaded and all 8 real product cards were present.

The current floating-phone captures are in `floating-phone-review/`. Those were captured separately at 1440×1000, 1280×900, 390×844, and 360×800. At the screenshot capture point, the catalog API was still loading; these are for hero layout/artwork review and do not claim successful current catalog rendering.

For the local visual capture, Chromium's web security was disabled so the local preview could read the public API across origins despite the backend CORS allowlist. Requests were read-only GETs. This is a screenshot-only CORS workaround; it does not verify browser CORS from the deployed storefront and does not change the application or backend.

## Validation

- `npm test`: 78 passed, 0 failed, 0 skipped.
- Guarded staging build: passed with `YOMART_BUILD_ENV=staging`, the configured API origin, and empty production-origin denylists.
- `git diff --check`: passed after the implementation and test changes.
- Homepage-specific tests continue to assert its existing reference treatment; this Shop pass changes only Shop-scoped styles plus the Shop-only header search icon condition.

## Remaining visual differences

- **Minor:** the live catalog has 4 categories and 8 products, not the reference mockup's illustrative categories/count. The UI reflects the API instead of inventing records or counts.
- **Minor:** the active global navigation says “Collections,” consistent with the site's existing naming, while the provided Shop image says “Brands.”

No other catalog content, prices, stock, ratings, discounts, or product records were fabricated for the screenshots.
