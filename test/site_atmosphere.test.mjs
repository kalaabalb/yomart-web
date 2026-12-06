import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('shared metallic atmosphere persists across routes and shifts with scrolling', async () => {
  const shell = await readFile(new URL('../src/components/SiteShell.jsx', import.meta.url), 'utf8');
  const styles = await readFile(new URL('../src/style.css', import.meta.url), 'utf8');

  assert.match(shell, /className=\{`site-atmosphere tone-\$\{atmosphereTone\}`\} aria-hidden="true"/);
  assert.match(shell, /const atmosphereTone = isHome \? 'home'.*isCatalog.*isCollections.*isAuth.*isSupport/s);
  assert.match(shell, /window\.addEventListener\('scroll', syncAtmosphere, \{ passive: true \}\)/);
  assert.match(shell, /requestAnimationFrame\(\(\) => \{[\s\S]*?--ambient-scroll-shift/);
  assert.match(shell, /removeEventListener\('scroll', syncAtmosphere\)/);
  assert.match(shell, /removeProperty\('--ambient-scroll-shift'\)/);
  assert.match(shell, /prefers-reduced-motion: reduce/);

  for (const tone of ['home', 'catalog', 'collections', 'auth', 'support', 'store']) {
    assert.match(styles, new RegExp(`site-atmosphere\\.tone-${tone}`));
  }
  assert.match(styles, /\.site-atmosphere \{ position: fixed; z-index: 0;[\s\S]*?pointer-events: none/);
  assert.match(styles, /\.site-atmosphere-sweep \{[\s\S]*?animation: site-atmosphere-glide/);
  assert.match(styles, /@keyframes site-atmosphere-glide/);
  assert.match(styles, /\.site-atmosphere \{ transform: none !important/);
});
