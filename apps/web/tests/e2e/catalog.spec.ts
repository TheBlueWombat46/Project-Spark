import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * M4a: Explorer against the real catalog (the default data mode). Works with the full build
 * or the mini fixture build in public/catalog; full-only checks read counts from the manifest.
 * Scryfall image requests are answered locally so runs don't depend on the network.
 */

const TINY_JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==',
  'base64',
);

async function boot(page: Page, { images = 'ok' as 'ok' | 'blocked' } = {}) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('booted')) {
      localStorage.clear();
      localStorage.setItem('mtgc.dev.v1', JSON.stringify({ state: { latencyMs: 0, failNextRequest: false, failAllRequests: false, collectionUnknown: false, chaosSeed: null, dataMode: 'catalog', cardImages: true }, version: 2 }));
      sessionStorage.setItem('booted', '1');
    }
  });
  await page.route('https://cards.scryfall.io/**', (r) =>
    images === 'ok' ? r.fulfill({ contentType: 'image/jpeg', body: TINY_JPEG }) : r.abort());
}

async function manifest(page: Page) {
  const res = await page.request.get('/catalog/manifest.json');
  return res.json() as Promise<{ scope: string; counts: { cards: number; commanders: number } }>;
}

async function openCard(page: Page, name: string) {
  await page.goto(`/#/explorer/results?type=cards&name=${encodeURIComponent(name)}`);
  await page.getByRole('link', { name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) }).first().click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

const facts = (page: Page) => page.locator('dl.facts');

test.beforeEach(async ({ page }) => { await boot(page); });

test('M4a-01 banner names the real catalog, its source and date; no sample wording', async ({ page }) => {
  const m = await manifest(page);
  await page.goto('/');
  const banner = page.getByRole('note');
  await expect(banner).toContainText('Real card catalog');
  await expect(banner).toContainText(m.counts.cards.toLocaleString('en-US'));
  await expect(banner).toContainText('Scryfall');
  await expect(banner).not.toContainText('Sample data only');
});

test('M4a-02 commander discovery covers every eligible commander', async ({ page }) => {
  const m = await manifest(page);
  await page.goto('/#/explorer/commanders');
  await expect(page.getByRole('button', { name: `Show ${m.counts.commanders.toLocaleString('en-US')} commanders` })
    .or(page.getByRole('button', { name: `Show ${m.counts.commanders} commanders` }))).toBeVisible();
  await page.goto('/#/explorer/results?type=commanders');
  await expect(page.getByText(`${m.counts.commanders.toLocaleString('en-US')} results`)).toBeVisible();
  if (m.scope === 'full') expect(m.counts.commanders).toBeGreaterThan(3500);
});

test('M4a-03 approved color rules on real identities (W, B required; R optional)', async ({ page }) => {
  await page.goto('/#/explorer/results?type=commanders&c=W!B!R%3F');
  await page.getByRole('button', { name: 'View settings' }).click();
  await page.getByRole('button', { name: 'Text list' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  // Best match puts three-color (optional red) commanders first.
  await expect(page.getByRole('link', { name: /^Alesha, Who Smiles at Death/ })).toBeVisible();
  // Nothing outside W/B/R, and nothing missing W or B.
  const labels = await page.locator('.result-row .pips').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? ''));
  expect(labels.length).toBeGreaterThan(0);
  for (const l of labels) {
    expect(l).toContain('White'); expect(l).toContain('Black');
    expect(l).not.toMatch(/Blue|Green|Colorless/);
  }
});

test('M7 primary playstyle: tagged strategies match, unknown commanders are "Not yet evaluated"', async ({ page }) => {
  await page.goto('/#/explorer/commanders');
  // Specs are sort options on the results now (20 Dec 2026): no preferences block, no Require box.
  await expect(page.getByText('More preferences')).toHaveCount(0);
  await expect(page.getByText('Require', { exact: true })).toHaveCount(0);
  await page.goto('/#/explorer/results?type=commanders&c=G!&p=tokens');
  await expect(page.getByRole('heading', { name: /Not yet evaluated/ })).toBeVisible();
  await expect(page.locator('.rr-tags', { hasText: /\/5/ })).toHaveCount(0);
});

test('M4a-05 unusual layouts: double-faced, split, meld result, Background, banned', async ({ page }) => {
  await openCard(page, 'Delver of Secrets // Insectile Aberration');
  await expect(page.getByRole('button', { name: 'Show back face' })).toBeVisible();
  await expect(facts(page)).toContainText('Double-faced (transforms)');
  await expect(facts(page)).toContainText('Can’t be your commander');

  await openCard(page, 'Fire // Ice');
  await expect(page.getByRole('button', { name: /Show back face/ })).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 3, name: 'Fire' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 3, name: 'Ice' })).toBeVisible();
  await expect(facts(page)).toContainText('Split card');

  await openCard(page, 'Brisela, Voice of Nightmares');
  await expect(facts(page)).toContainText('Can’t be your commander');

  await openCard(page, 'Candlekeep Sage');
  await expect(facts(page)).toContainText('Only as a second commander');

  await openCard(page, 'Nadu, Winged Wisdom');
  await expect(facts(page)).toContainText('banned in Commander');

  await openCard(page, 'Grist, the Hunger Tide');
  await expect(facts(page)).toContainText('Can be your commander (it’s a creature outside the battlefield)');
});

test('M4a-06 card detail: provenance, unknown is not zero, real printings', async ({ page }) => {
  await openCard(page, "Atraxa, Praetors' Voice");
  await expect(page.getByText(/Card data: Scryfall · as of/)).toBeVisible();
  await expect(facts(page)).toContainText('Can be your commander');
  // M7: a reviewed v0.3 profile (benchmark batch), never 1–5 scores.
  await expect(page.getByText(/Reviewed profile/)).toHaveCount(0); // development notes are off for testers
  await expect(page.locator('.metric .tag')).toHaveCount(0);
  await expect(page.locator('.metric-label', { hasText: 'Removal resilience' })).toBeVisible();
  await expect(page.getByText('Counters', { exact: true })).toBeVisible();
  await page.getByText('Combos and interactions').click();
  await expect(page.getByText(/Unknown — not “no combos”/)).toBeVisible();
  await page.getByText('Printings and collection').click();
  await expect(page.getByText(/paper printings?, newest first/)).toBeVisible();
  await expect(page.locator('.printing-row').first()).toBeVisible();
  await expect(page.getByText(/ownership is unknown/)).toBeVisible();
  await page.getByText('Rulings', { exact: true }).click();
  await expect(page.getByText('Official rulings, via Scryfall. Newest last.')).toBeVisible();
  await expect(page.locator('ul.rulings li').first()).toBeVisible();
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});

test('M4a-07 card images: linked image when it loads, labeled placeholder when it does not', async ({ page }) => {
  await openCard(page, "Atraxa, Praetors' Voice");
  await expect(page.locator('.profile-image img')).toHaveAttribute('src', /^https:\/\/cards\.scryfall\.io\/normal\//);
  await expect(page.locator('.profile-image img')).toHaveAttribute('alt', "Atraxa, Praetors' Voice");
});

test('M4a-07b image fallback', async ({ page, context }) => {
  await context.route('https://cards.scryfall.io/**', (r) => r.abort());
  await page.unroute('https://cards.scryfall.io/**');
  await openCard(page, "Atraxa, Praetors' Voice");
  await expect(page.locator('.profile-image .card-frame')).toContainText('Image unavailable');
});

test('M4a-08 advanced search offers combat keywords and the real Game Changer list', async ({ page }) => {
  await page.goto('/#/explorer/advanced');
  await page.getByText('Abilities').click();
  await expect(page.locator('#kw-select option', { hasText: /^Flying$/ })).toHaveCount(1); // the list loads with the catalog
  const options = await page.locator('#kw-select option').allTextContents();
  // Combat and protection keywords only (D-M4a-11): no ability words, mechanics or card names.
  expect(options).toEqual(expect.arrayContaining(['Flying', 'First strike', 'Indestructible']));
  for (const k of ['Partner', 'Landfall', 'Investigate']) expect(options).not.toContain(k);
  await page.locator('#kw-select').selectOption('Flying');
  await page.locator('#kw-select').selectOption('Lifelink');
  await page.getByRole('button', { name: /^Search/ }).click();
  await expect(page.getByRole('link', { name: /^Atraxa, Praetors' Voice/ }).first()).toBeVisible();

  await page.goto('/#/explorer/advanced');
  await page.getByRole('button', { name: 'Clear all' }).click();
  await page.getByText('Legality').click();
  await page.getByLabel('Game Changer').selectOption('yes');
  await page.getByRole('button', { name: /^Search/ }).click();
  await expect(page.getByRole('link', { name: /^Rhystic Study/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Sol Ring/ })).toHaveCount(0);
});

test('M4a-09 large result sets render in pages and keep their place', async ({ page }) => {
  const m = await manifest(page);
  test.skip(m.counts.cards <= 60, 'needs more than one page of cards');
  const t0 = Date.now();
  await page.goto('/#/explorer/results?type=cards&name=');
  await expect(page.getByText(`${m.counts.cards.toLocaleString('en-US')} results`)).toBeVisible();
  const elapsed = Date.now() - t0;
  expect(elapsed).toBeLessThan(8000);
  await expect(page.getByText(/^Showing 60 of/)).toBeVisible();
  await page.getByRole('button', { name: /^Show \d+ more$/ }).click();
  await expect(page.getByText(/^Showing 180 of/)).toBeVisible();
  const target = page.locator('.result-grid a, .result-list a').nth(150);
  const name = (await target.getAttribute('aria-label')) ?? (await target.textContent()) ?? '';
  await target.scrollIntoViewIfNeeded();
  await target.click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.goBack();
  await expect(page.getByText(/^Showing 180 of/)).toBeVisible();
  await expect(page.locator(`[data-anchor] a[aria-label="${name.replace(/"/g, '\\"')}"]`).first()).toBeInViewport();
});

test('M4a-10 compare shows v0.3 fields for real commanders, not scores', async ({ page }) => {
  for (const name of ['Tymna the Weaver', 'Kenrith, the Returned King']) {
    await openCard(page, name);
    await page.getByRole('button', { name: new RegExp(`Add ${name} to compare`) }).click();
  }
  await page.getByRole('link', { name: 'Compare 2 commanders' }).click();
  await expect(page.getByRole('rowheader', { name: 'Removal resilience' })).toBeVisible();
  await expect(page.locator('td [role="img"][aria-label="Medium"]').first()).toBeVisible(); // Kenrith: toughness 5, as a bar
  await expect(page.locator('td strong', { hasText: /\/5$/ })).toHaveCount(0);
});

test('M4a-11 no horizontal overflow at 360 px on long real names', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await openCard(page, 'Esika, God of the Tree // The Prismatic Bridge');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await page.goto('/#/explorer/results?type=commanders');
  const overflow2 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow2).toBeLessThanOrEqual(0);
});

test('M4a-12 catalog failure shows a retryable error, then recovers', async ({ page }) => {
  let fail = true;
  await page.route('**/catalog/cards.json*', (r) => (fail ? r.fulfill({ status: 503, body: '' }) : r.fallback()));
  await page.goto('/#/explorer/results?type=commanders');
  await expect(page.getByRole('alert')).toContainText('couldn’t be loaded');
  fail = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText(/\d results?/)).toBeVisible();
});

test('M4b-02 "Choose a Background" commanders find Backgrounds; others have no button', async ({ page }) => {
  await openCard(page, 'Wilson, Refined Grizzly');
  await page.getByRole('link', { name: 'Find a Background' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Backgrounds for Wilson, Refined Grizzly' })).toBeVisible();
  const blue = page.getByRole('region', { name: /^Adds blue$/ });
  await expect(blue.getByRole('link', { name: 'Candlekeep Sage' })).toBeVisible();
  await expect(blue).toContainText('Deck colors with it: Blue, Green');
  await blue.getByRole('link', { name: 'Candlekeep Sage' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Candlekeep Sage' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: /Backgrounds for Wilson/ })).toBeVisible();
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  await openCard(page, 'Tymna the Weaver');
  await expect(page.getByRole('link', { name: 'Find a Background' })).toHaveCount(0);
});

test('M4b-02b partner-style pairings have their own search', async ({ page }) => {
  await openCard(page, 'Tymna the Weaver');
  await page.getByRole('link', { name: 'Find a partner' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Partners for Tymna the Weaver' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sakashima of a Thousand Faces' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Atraxa, Praetors\' Voice' })).toHaveCount(0);

  await openCard(page, 'Rose Tyler');
  await page.getByRole('link', { name: 'Find a Doctor' }).click();
  await expect(page.getByRole('link', { name: 'The Tenth Doctor' })).toBeVisible();
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  await openCard(page, "Atraxa, Praetors' Voice");
  await expect(page.getByRole('link', { name: /^Find a / })).toHaveCount(0);
});

test('M4b-05 the Rules page links to the official rules instead of copying them', async ({ page }) => {
  await page.goto('/#/rules?r=702.19c');
  const official = page.getByRole('link', { name: /Open the official rules/ });
  await expect(official).toHaveAttribute('href', 'https://magic.wizards.com/en/rules');
  await expect(official).toHaveAttribute('target', '_blank');
  await expect(page.getByText('Rule 702.19c isn’t among our notes; look it up in the official rules.')).toBeVisible();
});

test('M4b-04 set and finish filters in Advanced search', async ({ page }) => {
  await page.goto('/#/explorer/advanced');
  await page.getByText('Printing', { exact: true }).click();
  const setPicker = page.getByLabel('Set');
  await expect(setPicker.locator('option').nth(1)).toBeAttached();     // the set list loads with the catalog
  await page.getByLabel('Finish').selectOption('etched');
  await page.getByRole('button', { name: /^Search/ }).click();
  await expect(page).toHaveURL(/finish=etched/);
  await expect(page.getByText(/\d results?/)).toBeVisible();
});

test('M4b-06 import a collection, see ownership on cards, back it up and clear it', async ({ page }) => {
  await openCard(page, "Atraxa, Praetors' Voice");
  await expect(page.getByRole('button', { name: /Collection status unknown/ })).toBeVisible();

  await page.goto('/#/collection');
  await page.getByLabel('Or paste it here').fill("2 Sol Ring\n1 Atraxa, Praetors' Voice\n1 Not A Real Card\nSol Ring");
  await page.getByRole('button', { name: 'Check pasted list' }).click();
  const preview = page.locator('.import-preview');
  await expect(preview).toContainText('2 rows matched, 1 not found, 1 unreadable');
  await expect(preview).toContainText('Not A Real Card');
  await preview.getByRole('button', { name: 'Save as my collection' }).click();
  await expect(page.getByRole('status')).toContainText('Saved 3 copies.');
  await expect(page.getByText(/2\s*cards, 3\s*copies/)).toBeVisible();
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  await page.getByRole('link', { name: "Atraxa, Praetors' Voice" }).click();
  await expect(page.getByRole('button', { name: /In your collection: 1 copy/ })).toBeVisible();

  await page.goto('/#/explorer/results?type=cards&ownership=owned');
  await expect(page.getByText('2 results')).toBeVisible();

  await page.goto('/#/collection');
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download backup' }).click();
  expect((await dl).suggestedFilename()).toMatch(/^mtg-companion-collection-\d{4}-\d{2}-\d{2}\.json$/);

  await page.getByRole('button', { name: 'Clear collection' }).click();
  await page.getByRole('button', { name: /Yes, clear 3 copies/ }).click();
  await expect(page.getByText('Nothing imported yet')).toBeVisible();
});
