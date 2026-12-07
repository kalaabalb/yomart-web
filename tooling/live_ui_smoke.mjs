import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = 'https://yomart.onrender.com';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const pageErrors = [];
page.on('pageerror', (error) => pageErrors.push(error.message));

try {
  await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.getByRole('link', { name: 'Shop', exact: true }).waitFor({ state: 'visible', timeout: 30000 });
  // The live service may be a production build. Preview-only assertions are
  // selected from the page's actual rendered mode instead of requiring a
  // preview banner that production builds intentionally omit.
  const preview = await page.getByText('Catalogue preview', { exact: true }).count() > 0;
  await page.getByRole('link', { name: 'Shop', exact: true }).click();
  await page.waitForURL(/\/products(?:\?.*)?$/, { timeout: 30000 });
  const firstCard = page.locator('a.product-card-link').first();
  await firstCard.waitFor({ state: 'visible', timeout: 30000 });
  if (preview) {
    assert.ok(await page.getByText('Price to be confirmed').count() > 0, 'preview catalog cards must mask prices');
    assert.equal(await page.getByText('In stock', { exact: true }).count(), 0, 'preview catalog must not show stock');
  }

  await firstCard.click();
  await page.waitForURL(/\/products\/[^/]+$/, { timeout: 30000 });
  const detailPrice = await page.locator('.detail-price').innerText();
  assert.ok(detailPrice.trim().length > 0, 'product detail must show its configured price state');
  if (preview) {
    await page.getByText('This item is currently unavailable in preview mode.', { exact: true }).waitFor({ state: 'visible' });
    assert.equal(await page.locator('button.detail-cta').first().isDisabled(), true, 'preview product add-to-cart must be disabled');
    assert.ok(detailPrice.includes('Price to be confirmed'));
  }

  await page.goto(`${base}/cart`, { waitUntil: 'domcontentloaded' });
  await page.getByText(/Your cart is empty/i).waitFor({ state: 'visible', timeout: 30000 });

  await page.goto(`${base}/login`, { waitUntil: 'domcontentloaded' });
  assert.ok(await page.locator('form').count() > 0, 'customer login form must render');

  await page.goto(`${base}/support`, { waitUntil: 'domcontentloaded' });
  assert.ok(await page.locator('main').count() > 0, 'support route must render');

  await page.goto(`${base}/privacy-policy.html`, { waitUntil: 'domcontentloaded' });
  const privacyRobots = await page.locator('meta[name="robots"]').getAttribute('content');
  assert.match(privacyRobots || '', /noindex/, 'draft privacy page must remain noindex');

  await page.goto(`${base}/account-deletion.html`, { waitUntil: 'domcontentloaded' });
  assert.ok(await page.locator('#delete-form').count() === 1, 'external account deletion form must render');
  assert.ok((await page.locator('script[src="/account-deletion-config.js"]').count()) === 1);

  await page.goto('https://yomart-admin.onrender.com/', { waitUntil: 'domcontentloaded' });
  assert.ok(await page.locator('form').count() > 0, 'admin sign-in form must render');

  assert.deepEqual(pageErrors, [], 'public pages must not throw browser runtime errors');
  console.log(`Live UI interaction smoke PASS (${preview ? 'preview' : 'production'} mode): home → catalog → product detail, cart, login, support, legal pages and admin sign-in${preview ? ', preview safety' : ''}.`);
} finally {
  await browser.close();
}
