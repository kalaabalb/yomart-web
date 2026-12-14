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


test('product gallery preserves full product imagery and cart interactions use shared motion', async () => {
  const styles = await readFile(new URL('../src/theme.css', import.meta.url), 'utf8');
  const productPage = await readFile(new URL('../src/pages/ProductPage.jsx', import.meta.url), 'utf8');
  const cartPage = await readFile(new URL('../src/pages/CartPage.jsx', import.meta.url), 'utf8');

  assert.match(styles, /\.detail-slide img\s*\{[^}]*object-fit: contain/);
  assert.match(styles, /\.thumbnail\.is-selected\s*\{[^}]*border-color: var\(--color-gold-500\)/);
  assert.match(styles, /\.cart-line:hover\s*\{[^}]*transform: translateY\(-3px\)/);
  assert.match(styles, /\.cart-line:hover \.cart-line-photo img\s*\{[^}]*transform: scale\(1\.045\)/);
  assert.match(styles, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(productPage, /onScroll=\{onGalleryScroll\}/);
  assert.match(productPage, /aria-pressed=\{selected === index\}/);
  assert.match(cartPage, /updateQuantity\(item\.productId, item\.quantity \+ 1\)/);
});

test('Shop route wrapper stays transparent so the shared atmosphere is not covered', async () => {
  const styles = await readFile(new URL('../src/theme.css', import.meta.url), 'utf8');
  assert.match(styles, /:root\[data-theme="dark"\] \.catalog-page\s*\{\s*background: transparent !important;/);
  assert.doesNotMatch(styles, /:root\[data-theme="light"\] \.catalog-page\s*\{\s*background: linear-gradient/);
});


test('lamp lighting is a transparent expanding field rather than an opaque screen cover', async () => {
  const styles = await readFile(new URL('../src/theme.css', import.meta.url), 'utf8');
  const wave = styles.slice(styles.lastIndexOf('/* Lamp lighting travels as a soft'));
  assert.match(wave, /radial-gradient\(circle at 78px 154px/);
  assert.match(wave, /clip-path: circle\(180vmax at 78px 154px\)/);
  assert.match(wave, /animation: lamp-theme-wave-spread 1900ms/);
  assert.doesNotMatch(wave, /background: #f2e6d2/);
  assert.match(wave, /mix-blend-mode: screen/);
});

test('homepage hero and atmosphere enter as coordinated living layers', async () => {
  const styles = await readFile(new URL('../src/theme.css', import.meta.url), 'utf8');
  const scene = styles.slice(styles.lastIndexOf('/* Living scene entrance'));
  assert.match(scene, /yomart-atmosphere-drift 42s/);
  assert.match(scene, /yomart-hero-object-arrive 1450ms/);
  assert.match(scene, /yomart-hero-object-breathe 11s/);
  assert.match(scene, /prefers-reduced-motion: reduce/);
});


test('theme changes reveal radially from the actual lamp bulb', async () => {
  const shell = await readFile(new URL('../src/components/SiteShell.jsx', import.meta.url), 'utf8');
  const styles = await readFile(new URL('../src/theme.css', import.meta.url), 'utf8');
  assert.match(shell, /getBoundingClientRect\(\)/);
  assert.match(shell, /document\.startViewTransition\(applyTheme\)/);
  assert.doesNotMatch(shell, /lamp-theme-wave/);
  const reveal = styles.slice(styles.lastIndexOf('/* Reveal the new theme as a true circular wave'));
  assert.match(reveal, /circle\(0 at var\(--theme-wave-x\) var\(--theme-wave-y\)\)/);
  assert.match(reveal, /circle\(220vmax at var\(--theme-wave-x\) var\(--theme-wave-y\)\)/);
  assert.match(reveal, /1850ms/);
});

test('secondary Glasswave scene moves in independent slow layers', async () => {
  const styles = await readFile(new URL('../src/theme.css', import.meta.url), 'utf8');
  const scene = styles.slice(styles.lastIndexOf('/* Give the secondary Glasswave artwork'));
  assert.match(scene, /yomart-atmosphere-breathe 48s/);
  assert.match(scene, /yomart-glass-ribbon-one 37s/);
  assert.match(scene, /yomart-glass-ribbon-two 53s/);
  assert.match(scene, /prefers-reduced-motion: reduce/);
});
