import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('collection hero cards form a keyboard and wheel-scrollable rail', async () => {
  const page = await readFile(new URL('../src/pages/CollectionsPage.jsx', import.meta.url), 'utf8');
  const styles = await readFile(new URL('../src/theme.css', import.meta.url), 'utf8');
  assert.match(page, /aria-label="Published collection highlights; horizontally scrollable"/);
  assert.match(page, /tabIndex=\{0\}/);
  assert.match(page, /onWheel=\{handleIntroRailWheel\}/);
  assert.match(page, /event\.key === 'ArrowRight'/);
  assert.match(page, /event\.key === 'ArrowLeft'/);
  assert.match(styles, /\.collections-intro-art\s*\{[^}]*display: flex;[^}]*overflow-x: auto/);
  assert.match(styles, /\.collections-intro-art \.collections-art-card:hover,[\s\S]*?transform: translateY\(-12px\)/);
  assert.match(styles, /\.collections-intro-art \.collections-art-card img,[\s\S]*?transform: none/);
});
