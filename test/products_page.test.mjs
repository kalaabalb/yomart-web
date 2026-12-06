import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('shop page keeps API-backed search and category filters in accessible desktop and mobile controls', async () => {
  const page = await readFile(new URL('../src/pages/ProductsPage.jsx', import.meta.url), 'utf8');
  const shell = await readFile(new URL('../src/components/SiteShell.jsx', import.meta.url), 'utf8');
  const styles = await readFile(new URL('../src/style.css', import.meta.url), 'utf8');
  assert.match(page, /getProducts\(\{ search, category, inStock: stockOnly \? 'true' : '' \}/);
  assert.match(page, /aria-label="Product categories"/);
  assert.match(page, /aria-pressed=\{!category\}/);
  assert.match(page, /aria-label="Filter products by category" value=\{category\}/);
  assert.match(shell, /aria-label="Search products by name"/);
  assert.match(page, /const search = params\.get\('q'\)/);
  assert.match(page, /\{!preview && <label className="stock-filter"/);
  assert.match(page, /<ProductGrid products=\{orderedProducts\} \/>/);
  assert.match(page, /categoryIcon\(item\.name\)/);
  assert.match(page, /aria-label="Product layout"/);
  assert.match(page, /className=\{`catalog-products \$\{viewMode\}`\}/);
  assert.match(page, /heroProduct = heroPool\.find/);
  assert.match(page, /staging\|test\|demo\|sample/);
  assert.match(shell, /const isDeals = isCatalog && new URLSearchParams\(location\.search\)\.get\('deals'\) === 'true'/);
  assert.match(shell, /const isShop = .*&& !isDeals/);
  assert.match(shell, /className=\{isDeals \? 'active' : undefined\}[^>]*to="\/products\?deals=true"/);
  assert.match(shell, /const isSupport = location\.pathname === '\/support'/);
  assert.match(shell, /const isCollections = location\.pathname === '\/collections'/);
  assert.match(shell, /collections-site-frame/);
  assert.match(shell, /support-site-frame/);
  for (const destination of ['Categories', 'Deals', 'About', 'Contact', 'Collections', 'Login', 'Register']) assert.match(shell, new RegExp(`>${destination}<`));
  assert.doesNotMatch(shell, />Brands</);
  assert.match(page, /resource\.error \? 'Catalog unavailable'/);
  assert.match(page, /Sort products/);
  assert.match(page, /setStockOnly\(!preview && params\.get\('inStock'\) === 'true'\)/);
  assert.doesNotMatch(page, /categoryCount|reviewCount|rating/);
  assert.match(styles, /\.catalog-content \{[^}]*grid-template-columns: minmax\(270px, 320px\)/);
  assert.match(styles, /\.main-nav a, \.nav-logout \{[^}]*white-space: nowrap/);
  assert.match(styles, /@media \(max-width: 1350px\) and \(min-width: 901px\)[\s\S]*?\.header-search \{ flex: 0 1 210px/);
  assert.match(styles, /\.catalog-mobile-category \{ display: none; \}/);
  assert.match(styles, /\.catalog-page \.catalog-toolbar\.is-preview \{ display: none; \}/);
  assert.match(styles, /@media \(max-width: 720px\)[\s\S]*?\.catalog-page \.catalog-toolbar\.is-preview \{ display: grid; \}/);
  assert.match(styles, /@media \(max-width: 720px\)[\s\S]*?\.catalog-sidebar \{ display: none; \}/);
  assert.match(styles, /@media \(max-width: 720px\)[\s\S]*?\.catalog-mobile-category \{[^}]*display: flex/);
  assert.match(styles, /@keyframes catalog-silver-drift/);
  assert.match(styles, /@keyframes catalog-light-sweep/);
  assert.match(styles, /@keyframes catalog-product-float/);
});

test('shop presentation follows the approved editorial composition without inventing catalog details', async () => {
  const page = await readFile(new URL('../src/pages/ProductsPage.jsx', import.meta.url), 'utf8');
  const shell = await readFile(new URL('../src/components/SiteShell.jsx', import.meta.url), 'utf8');
  const styles = await readFile(new URL('../src/style.css', import.meta.url), 'utf8');

  assert.match(shell, /isShopIndex && <div className="catalog-topline"><span>SHOP SMARTER\. LIVE BETTER\.<\/span><\/div>/);
  assert.match(shell, /isShopIndex \? <Search size=\{16\} aria-hidden="true" \/> : <ArrowRight size=\{16\} \/>/);
  assert.match(shell, /shop-index-site-frame/);
  assert.match(page, /loading="eager" fetchPriority="high"/);
  assert.match(page, /Discover premium products, handpicked for you\./);
  assert.match(page, /catalog-sidebar-callout" to=\{heroProduct \?/);
  assert.match(page, /<CatalogImage src=\{imageUrl\(heroImage\)\}/);
  assert.match(page, /heroProduct\?\.name \|\| 'Browse the catalog'/);
  assert.doesNotMatch(page, /247 products|\b124\b|\b96\b|categoryCount|productCount/);
  assert.match(styles, /\.catalog-hero-product \{ position: absolute; top: 0; right: 18%; width: auto; height: 210%/);
  assert.match(styles, /\.catalog-hero-product \{ top: 0; right: -34%; height: 250%/);
  assert.match(styles, /\.catalog-products \.product-grid \{ grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/);
  assert.match(styles, /\.catalog-category-list button svg \{ width: 27px; height: 27px/);
  assert.match(styles, /\.catalog-sidebar-callout-art/);
  assert.match(styles, /\.shop-index-site-frame \.main-nav \{ flex: 1 1 auto; justify-content: center/);
  assert.match(styles, /\.shop-index-site-frame \.catalog-topline/);
  assert.match(styles, /\.shop-index-site-frame \.main-nav\.is-open \{ display: flex; \}/);
});

test('shared product cards retain preview price and ordering restrictions with real detail links', async () => {
  const cards = await readFile(new URL('../src/components/CatalogCards.jsx', import.meta.url), 'utf8');
  assert.match(cards, /pricePending \? 'Price to be confirmed' : priceLabel\(price\)/);
  assert.match(cards, /!preview && !soldOut && <button[^>]*className=\{added \? 'quick-add is-added' : 'quick-add'\}/);
  assert.match(cards, /to=\{`\/products\/\$\{encodeURIComponent\(id\)\}`\}/);
});
