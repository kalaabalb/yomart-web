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
