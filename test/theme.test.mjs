import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTheme } from '../src/theme.js';

test('theme preference preserves explicit choices and uses OS preference on first visit', () => {
  assert.equal(resolveTheme('dark', true), 'dark');
  assert.equal(resolveTheme('light', false), 'light');
  assert.equal(resolveTheme(null, true), 'light');
  assert.equal(resolveTheme(null, false), 'dark');
  assert.equal(resolveTheme('invalid', false), 'dark');
});

import { readFile } from 'node:fs/promises';

test('Shop catalog surfaces follow the warm-light theme instead of retaining dark-only styling', async () => {
  const styles = await readFile(new URL('../src/theme.css', import.meta.url), 'utf8');
  for (const selector of [
    ':root[data-theme="light"] .catalog-hero',
    ':root[data-theme="light"] .catalog-sidebar',
    ':root[data-theme="light"] .catalog-category-list button.is-active',
    ':root[data-theme="light"] .catalog-results',
    ':root[data-theme="light"] .catalog-products .product-card',
    ':root[data-theme="light"] .catalog-products .product-photo',
    ':root[data-theme="light"] .catalog-products .product-card h3',
  ]) assert.ok(styles.includes(selector), `missing warm-light Shop treatment: ${selector}`);
  assert.match(styles, /:root\[data-theme="light"\] \.catalog-hero-artwork\s*\{[^}]*filter: brightness\(1\.12\)/);
});


test('storefront product cards, folder navigation and left pendant use the shared interaction treatment', async () => {
  const styles = await readFile(new URL('../src/theme.css', import.meta.url), 'utf8');
  const lamp = await readFile(new URL('../src/components/VintageLampSwitch.jsx', import.meta.url), 'utf8');

  assert.match(styles, /\.homepage \.product-card\s*\{[^}]*transition: transform 340ms/);
  assert.match(styles, /\.homepage \.product-card:hover,[\s\S]*?transform: translate3d\(0, -7px, 0\) scale\(1\.012\)/);
  assert.match(styles, /\.site-header \.main-nav a\.active,[\s\S]*?border-radius: 10px 10px 0 0/);
  assert.match(styles, /\.vintage-lamp\s*\{[^}]*left: clamp\(13px, 2vw, 30px\)/);
  assert.match(styles, /\.lamp-theme-wave\s*\{[^}]*clip-path: circle\(0 at 78px 154px\)/);
  assert.match(lamp, /M320 347V448/);
  assert.match(lamp, /y="432" width="26" height="56"/);
});
