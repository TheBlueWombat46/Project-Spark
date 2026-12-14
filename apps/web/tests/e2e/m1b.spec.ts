import { expect, test, type Page } from '@playwright/test';

async function boot(page: Page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('booted')) {
      localStorage.clear();
      localStorage.setItem('mtgc.dev.v1', JSON.stringify({ state: { latencyMs: 0, failNextRequest: false, failAllRequests: false, collectionUnknown: false, chaosSeed: null, dataMode: 'sample', cardImages: true }, version: 2 }));
      sessionStorage.setItem('booted', '1');
    }
  });
}
async function openMenuTo(page: Page, label: string) {
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('menuitem', { name: new RegExp(`^${label}`) }).click();
}
async function profileItem(page: Page, label: string) {
  await page.getByRole('button', { name: 'Open profile menu' }).click();
  await page.getByRole('menuitem', { name: new RegExp(`^${label}`) }).click();
}

test.beforeEach(async ({ page }) => { await boot(page); });

test('Feedback: favorite decks on Home with status, starred deck moves to top', async ({ page }) => {
  await page.goto('/');
  const tile = page.getByRole('region', { name: 'Favorite decks' });
  await expect(tile.getByText('Built', { exact: true })).toBeVisible();
  await expect(tile.getByText('Building', { exact: true })).toBeVisible();
  await expect(tile.getByText('Planning', { exact: true })).toBeVisible();
  await tile.getByRole('button', { name: /Favorite Sample deck C/ }).click();
  await expect(tile.locator('li').first()).toContainText('Sample deck C');
  await page.reload();
  await expect(page.getByRole('button', { name: /Unfavorite Sample deck C/ })).toBeVisible();
});

test('Feedback: advanced color and identity selectors, keywords, toughness, Game Changer', async ({ page }) => {
  await page.goto('/#/explorer/advanced');
  const identity = page.getByRole('group', { name: 'Color identity' });
  await identity.getByRole('button', { name: /^Red:/ }).click();
  await expect(identity.getByRole('button', { name: /^Red:/ })).toHaveAccessibleName('Red: Required');
  await page.getByRole('button', { name: /Search · 1 filter/ }).click();
  await expect(page.getByRole('link', { name: /Lightning Bolt/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Najeela/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Back to search options' }).click();
  await page.getByRole('button', { name: 'Clear all' }).click();

  await page.getByText('Abilities').click();
  await page.getByLabel('Keywords', { exact: true }).selectOption('Flying');
  await page.getByLabel('Keywords', { exact: true }).selectOption('Lifelink');
  const inc = page.getByRole('list', { name: 'Included keywords' });
  await expect(inc.getByRole('listitem')).toHaveCount(2);
  await expect(page.getByLabel('Keywords', { exact: true }).locator('option', { hasText: 'Flying' })).toHaveCount(0);
  await page.getByRole('button', { name: /Search · 1 filter/ }).click();
  await expect(page.getByRole('link', { name: /Atraxa/ })).toBeVisible();
  await expect(page.getByText('1 result')).toBeVisible();
  await page.getByRole('button', { name: 'Back to search options' }).click();
  await page.getByRole('button', { name: 'Remove Lifelink' }).click();
  await expect(inc.getByRole('listitem')).toHaveCount(1);
  await page.getByRole('button', { name: 'Clear all' }).click();

  await page.getByText('Characteristics').click();
  await expect(page.getByLabel('Toughness from')).toBeVisible();
  await page.getByText('Legality').click();
  await page.getByLabel('Game Changer').selectOption('yes');
  await page.getByRole('button', { name: /Search · 1 filter/ }).click();
  await expect(page.getByText('2 results')).toBeVisible();
});

test('Known issue fix: Edit search shows the criteria from a pasted link', async ({ page }) => {
  await page.goto('/#/explorer/results?type=commanders&c=G!&p=counters');
  await page.getByRole('button', { name: 'Back to search options' }).click();
  await expect(page.getByRole('button', { name: /^Green:/ })).toHaveAccessibleName('Green: Required');
  await expect(page.getByLabel('Primary')).toHaveValue('counters');
});

test('T51–T52 combos, T57/T59 printing bubbles and display setting, T62 collection sheet', async ({ page }) => {
  await page.goto('/#/explorer/card/sheoldred');
  await page.getByText('Combos and interactions').click();
  await expect(page.getByText('Sheoldred + Kenrith')).toBeVisible();
  await expect(page.getByText('Unverified — not established')).toBeVisible();

  await page.goto('/#/explorer/card/sol-ring');
  await page.getByText('Printings and collection').click();
  await expect(page.getByLabel('2 in decks')).toBeVisible();
  await expect(page.getByLabel('1 available')).toBeVisible();
  await page.getByRole('button', { name: /Sample Set A/ }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByText('Collection preview')).toBeVisible();
  await expect(sheet.getByText(/Sample deck A/)).toBeVisible();
  await expect(sheet.getByText(/Sample deck B/)).toBeVisible();
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('button', { name: /Sample Set A/ })).toBeFocused();

  await profileItem(page, 'Settings');
  await page.getByRole('button', { name: 'Total owned' }).click();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByLabel('2 owned')).toBeVisible();
});

test('T63–T66 rule popup, Open in Rules, back to card; T09 contextual launch keeps Rules place', async ({ page }) => {
  // Your own place in Rules first.
  await page.goto('/');
  await openMenuTo(page, 'Rules');
  await page.getByRole('button', { name: /702\.9 Flying/ }).click();
  await expect(page).toHaveURL(/rules\?r=702\.9/);

  await page.goto('/#/explorer/card/najeela');
  await page.getByText('Rulings', { exact: true }).click();
  await page.getByRole('button', { name: 'Rule 903.4' }).first().click();
  const pop = page.getByRole('dialog');
  await expect(pop.getByRole('heading', { name: /Rule 903\.4 — Color identity/ })).toBeVisible();
  await expect(pop.getByText(/Version sample-2026-12/)).toBeVisible();
  await pop.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('button', { name: 'Rule 903.4' }).first()).toBeFocused();

  await page.getByRole('button', { name: 'Rule 903.4' }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Open in Rules' }).click();
  await expect(page.locator('[aria-current="true"]')).toContainText('903.4');
  await page.getByRole('button', { name: 'Back to card' }).click();
  await expect(page.getByRole('heading', { name: 'Najeela, the Blade-Blossom' })).toBeVisible();

  await openMenuTo(page, 'Rules');
  await expect(page).toHaveURL(/rules\?r=702\.9/);

  await page.goto('/#/explorer/card/valki');
  await page.getByText('Rulings', { exact: true }).click();
  await expect(page.getByText('No linked rule')).toBeVisible();
});

test('T53–T56 compare list (was shortlist), compare 2 with unknowns visible, export, Anvil unavailable', async ({ page }) => {
  for (const id of ['atraxa', 'omnath-mana', 'kozilek-gd']) {
    await page.goto(`/#/explorer/card/${id}`);
    await page.getByRole('button', { name: /Add .* to compare/ }).click();
    // The circle grows into "Comparing" once picked.
    await expect(page.getByRole('button', { name: /Remove .* from compare/ })).toContainText('Comparing');
  }
  await page.goto('/#/explorer/card/jace-tms');
  await expect(page.getByRole('button', { name: /to compare/ })).toHaveCount(0); // commanders only

  await profileItem(page, 'Compare \\(3\\)');
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('checkbox')).toHaveCount(3);
  await sheet.getByRole('checkbox').nth(2).uncheck();
  await sheet.getByRole('button', { name: 'Compare 2' }).click();
  await expect(page.getByRole('heading', { name: 'Compare commanders' })).toBeVisible();
  const table = page.locator('table.compare');
  await expect(table.locator('thead th')).toHaveCount(3);
  await expect(table.getByText('Unknown').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Build with The Anvil' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Download CSV' })).toBeEnabled();
});

test('T44 view settings persist across reload', async ({ page }) => {
  await page.goto('/#/explorer/results?type=commanders');
  await page.getByRole('button', { name: 'View settings' }).click();
  await page.getByRole('button', { name: 'Text list' }).click();
  await page.getByLabel('Group by').selectOption('color');
  await page.getByRole('button', { name: 'Done' }).click();
  await page.reload();
  await expect(page.locator('.result-list').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Colorless/ })).toBeVisible();
});

for (const width of [360, 768]) {
  test(`T01 no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ['/', '/#/explorer', '/#/explorer/advanced', '/#/explorer/commanders', '/#/explorer/results?type=commanders', '/#/explorer/card/valki', '/#/explorer/compare?ids=atraxa,omnath-mana,kozilek-gd', '/#/rules']) {
      await page.goto(path);
      if (path.includes('advanced')) {
        for (const t of ['Abilities', 'Characteristics', 'Legality']) await page.getByText(t, { exact: true }).click();
      }
      await page.waitForTimeout(150);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(sw, path).toBeLessThanOrEqual(width);
    }
  });
}
