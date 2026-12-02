import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('product detail uses real API data and renders the editorial gallery and information layout', async () => {
  const page = await readFile(new URL('../src/pages/ProductPage.jsx', import.meta.url), 'utf8');
  const styles = await readFile(new URL('../src/style.css', import.meta.url), 'utf8');

  assert.match(page, /getProduct\(id, \{ signal \}\)/);
  assert.match(page, /product\?\.images/);
  assert.match(page, /detail-breadcrumb/);
  assert.match(page, /detail-thumbnails/);
  assert.match(page, /aria-pressed=\{selected === index\}/);
  assert.match(page, /role="tablist"/);
  assert.match(page, /role="tabpanel"/);
  assert.match(page, /setActiveInfoTab\('information'\)/);
  assert.match(page, /function moveInfoTab\(event\)/);
  assert.match(page, /event\.key === 'ArrowRight'/);
  assert.match(page, /Price to be confirmed/);
  assert.match(page, /This item is currently unavailable in preview mode/);
  assert.match(page, /disabled=\{preview \|\|/);
  assert.match(page, /product\.description \|\| 'No overview has been provided/);
  assert.doesNotMatch(page, /iPhone 16|fake|sample product|No reviews yet/);
  assert.match(styles, /\.site-frame:has\(\.product-detail\)/);
  assert.match(styles, /\.detail-gallery:has\(\.detail-thumbnails\)/);
  assert.match(styles, /@media \(max-width: 720px\)[\s\S]*?\.product-detail/);
});
