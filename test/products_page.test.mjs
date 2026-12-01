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
  assert.match(page, /heroProduct = products\.find/);
  assert.match(page, /staging\|test\|demo\|sample/);
  assert.match(shell, /const isEditorialNav = isHome \|\| isCatalog/);
  for (const destination of ['Categories', 'Deals', 'About', 'Contact', 'Brands', 'Login', 'Register']) assert.match(shell, new RegExp(`>${destination}<`));
  assert.match(page, /resource\.error \? 'Catalog unavailable'/);
  assert.match(page, /Sort products/);
  assert.match(page, /setStockOnly\(!preview && params\.get\('inStock'\) === 'true'\)/);
  assert.doesNotMatch(page, /categoryCount|reviewCount|rating/);
  assert.match(styles, /\.catalog-content \{[^}]*grid-template-columns: minmax\(270px, 320px\)/);
  assert.match(styles, /\.catalog-site-frame \.main-nav a \{[^}]*white-space: nowrap/);
  assert.match(styles, /@media \(max-width: 1350px\) and \(min-width: 901px\)[\s\S]*?\.catalog-site-frame \.header-search \{ flex-basis: 190px/);
  assert.match(styles, /\.catalog-mobile-category \{ display: none; \}/);
  assert.match(styles, /\.catalog-page \.catalog-toolbar\.is-preview \{ display: none; \}/);
  assert.match(styles, /@media \(max-width: 720px\)[\s\S]*?\.catalog-page \.catalog-toolbar\.is-preview \{ display: grid; \}/);
  assert.match(styles, /@media \(max-width: 720px\)[\s\S]*?\.catalog-sidebar \{ display: none; \}/);
  assert.match(styles, /@media \(max-width: 720px\)[\s\S]*?\.catalog-mobile-category \{[^}]*display: flex/);
  assert.match(styles, /@keyframes catalog-silver-drift/);
  assert.match(styles, /@keyframes catalog-light-sweep/);
  assert.match(styles, /@keyframes catalog-product-float/);
});

test('shared product cards retain preview price and ordering restrictions with real detail links', async () => {
  const cards = await readFile(new URL('../src/components/CatalogCards.jsx', import.meta.url), 'utf8');
  assert.match(cards, /pricePending \? 'Price to be confirmed' : priceLabel\(price\)/);
  assert.match(cards, /!preview && !soldOut && <button[^>]*className=\{added \? 'quick-add is-added' : 'quick-add'\}/);
  assert.match(cards, /to=\{`\/products\/\$\{encodeURIComponent\(id\)\}`\}/);
});
