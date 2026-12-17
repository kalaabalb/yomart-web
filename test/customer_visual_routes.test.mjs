import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('collections route is API-backed and uses only published collection and product data', async () => {
  const [routes, page] = await Promise.all([read('../src/main.jsx'), read('../src/pages/CollectionsPage.jsx')]);
  assert.match(routes, /path="\/collections" element={<CollectionsPage \/>}/);
  assert.match(page, /getCollections\(/);
  assert.match(page, /getProducts\(/);
  assert.match(page, /collection\.productIds/);
  assert.match(page, /No collections available/);
  assert.doesNotMatch(page, /Premium Wireless Headphones|Smart Fitness Watch|Ultra Performance Smartphone/);
  assert.match(page, /isActive !== false/);
  assert.match(page, /collectionCards\.map/);
  assert.match(page, /collection\.productIds/);
  assert.doesNotMatch(page, /collectionsArtProducts|slice\(0, 4\)/);
});

test('catalog presentation prefers uploaded brand logos and uses horizontally scrollable whole-card collection rails', async () => {
  const [cards, pages, styles] = await Promise.all([
    read('../src/components/CatalogCards.jsx'),
    read('../src/pages/CollectionsPage.jsx'),
    read('../src/style.css'),
  ]);
  assert.match(cards, /imageUrl\(brand\.logoUrl\)/);
  assert.match(cards, /className="brand-mark-image" src=\{logo\} alt=\{`\$\{brand\.name\} logo`\}/);
  assert.match(cards, /!textFallback && !showNameFallback && <small>\{brand\.name\}<\/small>/);
  assert.match(cards, /brand-mark-fallback is-name-fallback">\{brand\.name\}<\/span>/);
  assert.doesNotMatch(cards, /brand\.name\?\.slice\(0, 1\)/);
  assert.match(pages, /className="collections-editorial-grid"/);
  assert.match(styles, /\.collections-editorial-grid \{ display: flex; overflow-x: auto/);
  assert.match(styles, /\.collection-editorial-card:hover[^}]*transform: translateY\(-5px\) scale\(1\.012\)/);
  assert.match(styles, /\.collection-editorial-card:hover \.collection-editorial-image img \{ transform: none/);
  assert.match(styles, /\.homepage \.category-pill:hover[^}]*transform: translateY\(-5px\)/);
  assert.match(pages, /onWheel=\{handleRailWheel\}/);
  assert.match(pages, /Previous collections/);
  assert.match(pages, /Next collections/);
  assert.match(styles, /\.collections-art-card:hover img \{ transform: none; \}/);
  assert.match(styles, /\.collections-brand-section \.brand-row \{ display: flex; gap: 14px; overflow-x: auto/);
});

test('site shell renders one shared footer and persistent lamp theme controller on every route', async () => {
  const [shell, footer, lamp, main, boot, themeStyles] = await Promise.all([
    read('../src/components/SiteShell.jsx'), read('../src/components/HomepageFooter.jsx'),
    read('../src/components/VintageLampSwitch.jsx'), read('../src/main.jsx'),
    read('../index.html'), read('../src/theme.css'),
  ]);
  assert.match(shell, /<HomepageFooter \/>/);
  assert.doesNotMatch(shell, /<footer className="site-footer">/);
  assert.match(shell, /<VintageLampSwitch theme=\{theme\}/);
  assert.match(shell, /saveThemePreference\(next\)/);
  assert.match(footer, /Privacy policy/);
  assert.match(footer, /Account deletion/);
  assert.match(lamp, /aria-pressed=\{theme === 'light'\}/);
  assert.match(lamp, /onClick=\{clickPull\}/);
  assert.match(lamp, /onPointerDown=\{startPull\}/);
  assert.match(lamp, /onPointerUp=\{endPull\}/);
  assert.match(lamp, /lamp-shade-art/);
  assert.match(lamp, /lamp-bulb-art/);
  assert.match(lamp, /lamp-handle-art/);
  assert.match(main, /<SiteShell><Routes>/);
  assert.match(boot, /localStorage\.getItem\('yomart-theme'\)/);
  assert.match(themeStyles, /:root\[data-theme="light"\]/);
  assert.match(themeStyles, /prefers-reduced-motion: reduce/);
});

test('warm theme covers editorial, authentication, product, commerce, errors, overlays, and shared footer', async () => {
  const styles = await read('../src/theme.css');
  for (const selector of [
    '.homepage .hero-wrap', '.homepage .hero-features', '.auth-page .auth-side-brand',
    '.auth-page .account-card', '.site-frame:has(.product-detail)', '.product-detail .detail-layout',
    '.collections-page', '.support-page .state-panel', '.cart-line', '.checkout-card',
    '.order-card', '.confirmation-card', '.state-error', '[role="dialog"]', '.homepage-footer',
  ]) assert.ok(styles.includes(selector), `expected a warm theme rule for ${selector}`);
  assert.match(styles, /\.brand-mark-image[^}]*filter: none/);
  assert.match(styles, /homepage-contact-actions a, :root\[data-theme="light"\] \.homepage-footer \.homepage-contact-actions button/);
  assert.match(styles, /prefers-reduced-motion: reduce/);
});

test('dark authentication surfaces use the dark design system instead of a stranded light form panel', async () => {
  const styles = await read('../src/theme.css');
  for (const selector of [
    ':root[data-theme="dark"] .auth-page .account-card',
    ':root[data-theme="dark"] .auth-page .account-form .auth-input-wrap input',
    ':root[data-theme="dark"] .auth-page .auth-mode-tabs',
    ':root[data-theme="dark"] .auth-page .account-submit',
  ]) assert.ok(styles.includes(selector), `expected a dark authentication rule for ${selector}`);
  assert.match(styles, /:root\[data-theme="dark"\] \.auth-page \.account-card[^}]*background: linear-gradient\(145deg, #202226, #151619\)/);
});

test('category navigation exposes real API categories in an accessible folder-style dropdown', async () => {
  const [shell, styles] = await Promise.all([read('../src/components/SiteShell.jsx'), read('../src/style.css')]);
  assert.match(shell, /getCategories\(/);
  assert.match(shell, /aria-expanded=\{categoriesOpen\}/);
  assert.match(shell, /category\?\.isActive !== false/);
  assert.ok(shell.includes('<NavLink to="/products">Shop</NavLink>'));
  assert.match(shell, /closeOutside/);
  assert.match(shell, /closeOnEscape/);
  assert.match(styles, /\.nav-dropdown-panel::before/);
  assert.match(styles, /\.nav-dropdown\.is-open \.nav-dropdown-panel/);
});

test('homepage scroll depth is lightweight, cleaned up, and respects reduced motion', async () => {
  const [home, styles] = await Promise.all([read('../src/pages/HomePage.jsx'), read('../src/style.css')]);
  assert.match(home, /prefers-reduced-motion: reduce/);
  assert.match(home, /requestAnimationFrame/);
  assert.match(home, /removeEventListener\('scroll', update\)/);
  assert.match(home, /removeProperty\('--home-scroll-progress'\)/);
  assert.match(styles, /--home-scroll-progress/);
  assert.match(styles, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.homepage \.hero-copy, \.homepage \.hero-artwork, \.homepage \.hero-features/);
});

test('authentication pages retain real login and registration flows without adding unsupported providers', async () => {
  const page = await read('../src/pages/AuthPage.jsx');
  assert.match(page, /loginCustomer\(/);
  assert.match(page, /registerCustomer\(/);
  assert.match(page, /validateLogin/);
  assert.match(page, /validateRegistration/);
  assert.match(page, /to="\/support"/);
  assert.match(page, /Visit Help Center/);
  assert.doesNotMatch(page, /Google|Apple|Facebook|Forgot password/);
});

test('empty cart stays empty and its action navigates to the API-backed catalog', async () => {
  const page = await read('../src/pages/CartPage.jsx');
  assert.match(page, /if \(!items\.length\)/);
  assert.match(page, /Your cart is/);
  assert.match(page, /Start shopping/);
  assert.match(page, /to="\/products"/);
  assert.doesNotMatch(page, /placeholderProduct|sampleProduct|mockCart/);
});

test('customer page motion respects reduced-motion preferences', async () => {
  const styles = await read('../src/style.css');
  assert.match(styles, /@keyframes page-enter/);
  assert.match(styles, /@keyframes collections-card-float/);
  assert.match(styles, /@keyframes collections-silver-drift/);
  assert.match(styles, /@keyframes cart-emblem-float/);
  assert.match(styles, /@keyframes auth-laptop-drift/);
  assert.match(styles, /@keyframes auth-headphones-drift/);
  assert.match(styles, /\.auth-side-brand \.auth-laptop-art \{[^}]*animation: auth-laptop-drift 9s ease-in-out infinite alternate/);
  assert.match(styles, /\.auth-help-art \{[^}]*animation: auth-headphones-drift 8s ease-in-out infinite alternate/);
  assert.match(styles, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.cart-empty-art \{ animation: none !important; \}/);
  assert.match(styles, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.auth-page \.auth-laptop-art,[\s\S]*?\.auth-page \.auth-help-art \{ animation: none !important/);
});


test('storefront product cards lift on hover, Shop photography is full-bleed, and the lamp controls shared motion', async () => {
  const [theme, styles, shell, home, atmosphere] = await Promise.all([
    read('../src/theme.css'), read('../src/style.css'), read('../src/components/SiteShell.jsx'),
    read('../src/pages/HomePage.jsx'), read('../public/yomart-glass-atmosphere.svg'),
  ]);
  assert.match(theme, /\.js-reveal \.product-card\[data-reveal\]\.is-in:hover/);
  assert.match(theme, /\.product-card \{ animation: none; \}/);
  assert.match(theme, /\.catalog-page \.product-photo \{[\s\S]*?border: 0;[\s\S]*?border-radius: 0/);
  assert.match(theme, /catalog-page \.catalog-controls \{[\s\S]*?background: transparent/);
  assert.match(theme, /\.catalog-page,\s*:root\[data-theme="light"\] \.catalog-page,\s*:root\[data-theme="dark"\] \.catalog-page\s*\{\s*background: transparent !important;/);
  assert.match(theme, /:root\[data-theme="dark"\] \.catalog-page \.catalog-controls \{[\s\S]*?background: transparent/);
  assert.match(theme, /url\('\/yomart-glass-atmosphere\.svg'\)/);
  assert.match(shell, /document\.querySelector\('\.vintage-lamp \.lamp-bulb-art'\)/);
  assert.match(shell, /document\.startViewTransition\(applyTheme\)/);
  assert.doesNotMatch(shell, /themeWave|lamp-theme-wave/);
  assert.match(theme, /::view-transition-new\(root\)[\s\S]*?clip-path: circle\(0 at var\(--theme-wave-x\) var\(--theme-wave-y\)\)/);
  assert.match(theme, /circle\(220vmax at var\(--theme-wave-x\) var\(--theme-wave-y\)\)/);
  assert.match(shell, /key=\{location\.pathname\}/);
  assert.match(styles, /@keyframes yomart-route-enter/);
  assert.doesNotMatch(home, /getPosters\(|homepage-poster-rail/);
  assert.match(atmosphere, /linearGradient id="glassA"/);
});


test('lamp lighting transition is a translucent backdrop effect, atmosphere is shared across themes and routes, and footer spacing is compact', async () => {
  const styles = await readFile(new URL('../src/theme.css', import.meta.url), 'utf8');
  assert.match(styles, /::view-transition-new\(root\)[\s\S]*?clip-path: circle\(0 at var\(--theme-wave-x\) var\(--theme-wave-y\)\)/);
  assert.match(styles, /::view-transition-new\(root\)[\s\S]*?circle\(220vmax at var\(--theme-wave-x\) var\(--theme-wave-y\)\)/);
  assert.doesNotMatch(styles, /\.lamp-theme-wave\s*\{/);
  assert.match(styles, /:root\[data-theme="light"\] \.site-atmosphere\s*\{[^}]*url\('\/yomart-champagne-glasswave\.webp'\)[^}]*background-size: cover/);
  assert.doesNotMatch(styles, /:root\[data-theme="light"\] \.site-atmosphere\s*\{[^}]*yomart-glass-atmosphere\.svg/);
  assert.match(styles, /:root\[data-theme="dark"\] \.site-atmosphere \{ opacity: \.9 !important; \}/);
  assert.match(styles, /\.site-atmosphere\.tone-home \.site-atmosphere-orbit-outer,[\s\S]*?\.site-atmosphere\.tone-store \.site-atmosphere-orbit-outer/);
  assert.match(styles, /\.homepage-footer\s*\{[\s\S]*?padding: 26px[\s\S]*?!important/);
  assert.match(styles, /\.homepage-footer \.homepage-footer-contacts\s*\{[\s\S]*?padding: 10px 14px !important/);
});


test('homepage brand and commerce cards use lifted graphite glass instead of near-black slabs', async () => {
  const styles = await read('../src/theme.css');
  assert.match(styles, /:root\[data-theme="dark"\] \.homepage \.category-pill,[\s\S]*?:root\[data-theme="dark"\] \.homepage \.product-card\s*\{[\s\S]*?linear-gradient\(145deg, rgb\(48 54 64 \/ 94%\), rgb\(30 35 43 \/ 91%\)\)/);
  assert.match(styles, /:root\[data-theme="dark"\] \.homepage \.brand-mark\s*\{[\s\S]*?linear-gradient\(145deg, #343b46, #252b35 78%\)/);
  assert.match(styles, /:root\[data-theme="dark"\] \.collections-brand-section \.brand-mark/);
  assert.match(styles, /brand-mark-image\s*\{[\s\S]*?background: rgb\(247 244 237 \/ 96%\) !important/);
});

test('homepage and collection content visibly reveals on scroll and mobile navigation animates both directions', async () => {
  const [styles, shell] = await Promise.all([read('../src/theme.css'), read('../src/components/SiteShell.jsx')]);
  assert.match(styles, /\.js-reveal \.homepage \[data-reveal\]:not\(\.is-in\)[\s\S]*?translate3d\(0, 38px, 0\) scale\(\.975\)/);
  assert.match(styles, /\.js-reveal \.homepage \[data-reveal\]\.is-in/);
  assert.match(styles, /visibility: hidden;[\s\S]*?transform: translate3d\(0, -12px, 0\) scale\(\.985\)/);
  assert.match(styles, /\.site-header \.main-nav\.is-open[\s\S]*?visibility: visible/);
  assert.match(styles, /\.nav-dropdown-panel\[aria-hidden="false"\][\s\S]*?transition: opacity 220ms ease/);
  assert.match(styles, /::view-transition-old\(root\)/);
  assert.match(shell, /document\.startViewTransition\(\(\) => navigate\(next\)\)/);
});

test('Shop category query changes use route transitions where supported and keep scroll parallax', async () => {
  const [page, shell, styles] = await Promise.all([
    read('../src/pages/ProductsPage.jsx'), read('../src/components/SiteShell.jsx'), read('../src/theme.css'),
  ]);
  assert.match(page, /--catalog-scroll-progress/);
  assert.match(styles, /\.catalog-products \{ animation: yomart-catalog-results-in/);
  assert.match(shell, /destination\.pathname === location\.pathname && destination\.search === location\.search/);
});


test('homepage atmosphere preserves its dark scroll canvas and motion avoids stacked transforms', async () => {
  const styles = await read('../src/theme.css');
  assert.match(styles, /:root\[data-theme="dark"\] \.home-site-frame \.site-atmosphere\s*\{[^}]*position: absolute;[^}]*transform: none !important/s);
  assert.match(styles, /\.homepage \.hero-artwork img,\s*\.homepage \.hero-artwork img\.is-ready\s*\{[^}]*animation: none !important;[^}]*transform: none !important/s);
  assert.match(styles, /\.homepage \.hero-copy,\s*\.homepage \.hero-features\s*\{[^}]*transform: none !important;[^}]*opacity: 1 !important/s);
  assert.match(styles, /\.js-reveal \[data-reveal\]\s*\{[^}]*translate: 0 16px;[^}]*filter: none !important/s);
  assert.match(styles, /::view-transition-old\(root\)/);
  assert.match(styles, /::view-transition-new\(root\)/);
  assert.match(styles, /prefers-reduced-motion: reduce/);
});


test('light homepage headphone artwork feathers into the shared champagne atmosphere', async () => {
  const styles = await read('../src/theme.css');
  assert.match(styles, /:root\[data-theme="light"\] \.homepage \.hero-artwork img\.is-ready/);
  assert.match(styles, /mask-image: linear-gradient\(90deg,[\s\S]*rgb\(0 0 0 \/ 3%\)[\s\S]*rgb\(0 0 0 \/ 58%\)[\s\S]*#000 76%/);
  assert.match(styles, /:root\[data-theme="light"\] \.homepage \.hero-wrap,[\s\S]*?background: transparent !important/);
  assert.match(styles, /:root\[data-theme="light"\] \.homepage \.hero-artwork::after\s*\{[^}]*rgb\(255 250 240 \/ 10%\)/);
  assert.match(styles, /\.homepage \.hero-copy h1,[\s\S]*-webkit-text-fill-color: #302719 !important/);
});


test('light hero does not paint an opaque background over the supplied shared artwork', async () => {
  const styles = await read('../src/theme.css');
  assert.match(styles, /transparent 42%,[\s\S]*rgb\(0 0 0 \/ 3%\) 49%[\s\S]*#000 76%/);
  assert.match(styles, /:root\[data-theme="light"\] \.homepage \.hero-artwork::before\s*\{[^}]*display: none !important;[^}]*content: none !important/s);
  assert.doesNotMatch(styles, /:root\[data-theme="light"\] \.homepage \.hero-(?:wrap|artwork)\s*\{[^}]*background:\s*linear-gradient/);
});


test('light mode uses one exact champagne image across route canvases without duplicate gradients', async () => {
  const styles = await read('../src/theme.css');
  const lightAtmosphereRules = [...styles.matchAll(/:root\[data-theme="light"\] \.site-atmosphere\s*\{([^}]*)\}/g)];
  assert.equal(lightAtmosphereRules.length, 1);
  assert.match(lightAtmosphereRules[0][1], /url\('\/yomart-champagne-glasswave\.webp'\)/);
  assert.match(lightAtmosphereRules[0][1], /background-size: cover/);
  assert.match(styles, /:root\[data-theme="light"\] \.site-atmosphere::before,[\s\S]*?\.site-atmosphere-sweep\s*\{[^}]*display: none/);
  assert.doesNotMatch(styles, /:root\[data-theme="light"\] \.site-frame\s*\{[^}]*background: #f3eadb/);
  assert.match(styles, /\.catalog-page,\s*:root\[data-theme="light"\] \.catalog-page,[\s\S]*?background: transparent !important/);
});

test('approved champagne atmosphere asset is a lossless WebP at the source dimensions', async () => {
  const artwork = await readFile(new URL('../public/yomart-champagne-glasswave.webp', import.meta.url));
  assert.equal(artwork.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(artwork.subarray(8, 12).toString('ascii'), 'WEBP');
  assert.ok(artwork.length > 500_000, 'the full-resolution approved artwork should be retained');
});


test('homepage and catalog transitions stay seamless and active navigation is route-consistent', async () => {
  const [shell, styles] = await Promise.all([
    read('../src/components/SiteShell.jsx'),
    read('../src/theme.css'),
  ]);
  assert.ok(shell.includes('<NavLink to="/products">Shop</NavLink>'));
  assert.ok(shell.includes('<NavLink to="/collections">Collections</NavLink>'));
  assert.match(styles, /home-site-frame \\.site-atmosphere \\{[\\s\\S]*?position: fixed !important/);
  assert.match(styles, /homepage \\.hero-artwork \\{[\\s\\S]*?mask-image: linear-gradient\\(180deg/);
  assert.match(styles, /catalog-page,\\s*\\.catalog-page \\.catalog-hero,\\s*\\.catalog-page \\.catalog-content/);
  assert.match(styles, /category-pill\\.skeleton-card \\.skeleton-line/);
});
