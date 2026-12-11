import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

globalThis.__YOMART_DEPLOYMENT__ = { apiOrigin: 'https://api.example' };

const { getRetailerContacts } = await import('../src/api/catalog.js');
const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('retailer contact client calls the public endpoint and unwraps the configured response', async () => {
  let request;
  globalThis.fetch = async (url) => {
    request = url;
    return {
      ok: true,
      status: 200,
      json: async () => ({ success: true, data: [{
        label: 'Customer care', description: 'Published contact option', type: 'phone',
        value: '+251911111111', href: 'tel:+251911111111', placement: 'storefront_footer',
      }] }),
    };
  };
  const contacts = await getRetailerContacts({ signal: new AbortController().signal });
  assert.equal(request, 'https://api.example/retailer-contacts');
  assert.equal(contacts[0].placement, 'storefront_footer');
  assert.equal(contacts[0].href, 'tel:+251911111111');
});

test('homepage lower sections keep real catalog actions, visible benefit copy, and homepage-only footer structure', async () => {
  const [home, shell, footer, styles, contactComponent] = await Promise.all([
    read('../src/pages/HomePage.jsx'), read('../src/components/SiteShell.jsx'),
    read('../src/components/HomepageFooter.jsx'), read('../src/style.css'), read('../src/components/RetailerContacts.jsx'),
  ]);
  for (const phrase of ['Wide Selection', 'Across Categories', 'Trusted Marketplace', 'Shop with Confidence', 'Clear Offers', 'When listed in catalog']) assert.match(home, new RegExp(phrase));
  assert.match(home, /<ProductGrid products=\{productList\.slice\(0, 8\)\}/);
  assert.doesNotMatch(home, /homepage-collection-callout|featuredCollectionProduct|Explore the catalog/);
  assert.match(home, /<Link[^>]*to="\/collections"/);
  assert.match(home, /brandProducts\.get\(id\)/);
  assert.match(home, /isSyntheticCollection/);
  assert.match(home, /staging\|test\|demo\|sample/);
  assert.match(home, /<BrandMark brand=\{brand\}/);
  assert.match(shell, /<HomepageFooter \/>/);
  assert.doesNotMatch(shell, /isHome \? <HomepageFooter/);
  assert.match(footer, /Privacy policy/);
  assert.match(footer, /Account deletion/);
  assert.match(footer, /Help &amp; Support/);
  assert.match(contactComponent, /homepageFallback/);
  assert.match(contactComponent, /state\.retry/);
  assert.match(contactComponent, /Contact options are temporarily unavailable/);
  assert.match(contactComponent, /No contact options are currently published/);
  assert.match(contactComponent, /to="\/support"/);
  assert.match(styles, /\.homepage-footer \{/);
  assert.doesNotMatch(styles, /\.homepage-collection-callout|\.homepage-collection-art|\.homepage-collection-copy/);
  assert.match(styles, /\.homepage > \.content-section \{[^}]*border: 0; border-radius: 0;[^}]*background: transparent; box-shadow: none/);
  assert.match(await read('../src/theme.css'), /:root\[data-theme="light"\] \.homepage > \.content-section \{ color: #[a-f0-9]+; background: transparent; box-shadow: none/);
  assert.doesNotMatch(footer, /to="\/#about"/);
  assert.match(home, /getPosters\(/);
  assert.match(home, /imageUrl\(poster\.imageUrl\)/);
  assert.match(home, /poster\?\.isActive !== false/);
  assert.ok(home.indexOf('homepage-poster-rail') > home.indexOf('id="brands"'), 'admin-managed posters follow catalog sections, not the hero');
});
