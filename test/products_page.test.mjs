import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('shop page keeps API-backed search and category filters in accessible desktop and mobile controls', async () => {
  const page = await readFile(new URL('../src/pages/ProductsPage.jsx', import.meta.url), 'utf8');
  const styles = await readFile(new URL('../src/style.css', import.meta.url), 'utf8');
  assert.match(page, /getProducts\(\{ search, category, inStock: stockOnly \? 'true' : '' \}/);
  assert.match(page, /aria-label="Product categories"/);
  assert.match(page, /aria-pressed=\{!category\}/);
  assert.match(page, /aria-label="Filter products by category" value=\{category\}/);
  assert.match(page, /aria-label="Search products by name"/);
  assert.match(page, /\{!preview && <label className="stock-filter"/);
  assert.match(page, /<ProductCard key=\{product\._id \|\| product\.id\} product=\{product\}/);
  assert.match(page, /Sort products/);
  assert.match(page, /Grid view/);
  assert.match(page, /List view/);
  assert.match(page, /Catalog image: \$\{heroProduct\.name\}/);
  assert.match(styles, /\.catalog-layout \{ width: min\(1480px, calc\(100% - 56px\)\); display: grid;/);
  assert.match(styles, /\.catalog-page \.catalog-mobile-category \{ display: none; \}/);
  assert.match(styles, /@media \(max-width: 620px\)[\s\S]*?\.catalog-sidebar \{ display: none; \}/);
  assert.match(styles, /@media \(max-width: 620px\)[\s\S]*?\.catalog-mobile-category \{[^}]*display: flex/);
  assert.match(styles, /\.shop-editorial-art \{ position: absolute/);
  assert.match(styles, /\.catalog-page \.product-grid \{ grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/);
});

test('shared product cards retain preview price and ordering restrictions with real detail links', async () => {
  const cards = await readFile(new URL('../src/components/CatalogCards.jsx', import.meta.url), 'utf8');
  assert.match(cards, /pricePending \? 'Price to be confirmed' : priceLabel\(price\)/);
  assert.match(cards, /product\.price === null \|\| product\.price === undefined \|\| product\.price === ''/);
  assert.match(cards, /!preview && !soldOut && <button[^>]*className=\{added \? 'quick-add is-added' : 'quick-add'\}/);
  assert.match(cards, /to=\{`\/products\/\$\{encodeURIComponent\(id\)\}`\}/);
});

test('shop navigation keeps all reference destinations and existing customer controls', async () => {
  const shell = await readFile(new URL('../src/components/SiteShell.jsx', import.meta.url), 'utf8');
  assert.match(shell, /isShop && <>/);
  for (const label of ['Categories', 'Deals', 'About', 'Contact', 'Brands', 'Login', 'Register']) assert.ok(shell.includes(label));
  assert.match(shell, /to="\/products\?inStock=true">Deals/);
  assert.match(shell, /className="header-search"/);
  assert.match(shell, /className="account-link"/);
  assert.match(shell, /className="bag-link"/);
});
