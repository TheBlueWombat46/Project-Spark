import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const dev = (over: Record<string, unknown> = {}) => ({
  state: { latencyMs: 0, failNextRequest: false, failAllRequests: false, collectionUnknown: false, chaosSeed: null, dataMode: 'sample', cardImages: true, ...over },
  version: 2,
});

async function boot(page: Page, devOver: Record<string, unknown> = {}) {
  await page.addInitScript((d) => {
    if (!sessionStorage.getItem('booted')) {
      localStorage.clear();
      localStorage.setItem('mtgc.dev.v1', JSON.stringify(d));
      sessionStorage.setItem('booted', '1');
    }
  }, dev(devOver));
}

async function openMenuTo(page: Page, label: string) {
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('menuitem', { name: new RegExp(`^${label}`) }).click();
}

test.beforeEach(async ({ page }) => { await boot(page); });

test('T05–T07 menu lists 7 destinations, unavailable ones labeled, header has no search', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('header input')).toHaveCount(0);
  await page.getByRole('button', { name: 'Open menu' }).click();
  const items = page.getByRole('menuitem');
  await expect(items).toHaveCount(7);
  await expect(page.getByRole('menu').getByText('Not available yet')).toHaveCount(3);
  await expect(page.getByRole('menu').getByText('Preview')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Open profile menu' }).click();
  await page.getByRole('menuitem', { name: /Notifications/ }).click();
  await expect(page.getByText('No notifications yet.')).toBeVisible();
});

test('T12–T13, T16 entry actions and autocomplete without sign-in', async ({ page }) => {
  await page.goto('/#/explorer');
  await expect(page.getByRole('link', { name: /Advanced search/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Find Commanders/ })).toBeVisible();
  await expect(page.getByText(/sign in/i)).toHaveCount(0);
  await page.getByRole('combobox').fill('kre');
  await page.getByRole('option', { name: /Krenko/ }).click();
  await expect(page.getByRole('heading', { name: 'Krenko, Mob Boss' })).toBeVisible();
});

test('T17–T20 advanced filters keep values when collapsed, count, clear and search', async ({ page }) => {
  await page.goto('/#/explorer/advanced');
  await page.getByLabel('Type line contains').fill('Elf');
  await page.getByText('Characteristics').click();
  await page.getByLabel('Mana value from').fill('3');
  await page.getByText('Identity', { exact: true }).click(); // collapse
  await page.getByText('Identity', { exact: true }).click(); // reopen
  await expect(page.getByLabel('Type line contains')).toHaveValue('Elf');
  await expect(page.getByRole('button', { name: 'Search · 2 filters' })).toBeVisible();
  await page.getByRole('button', { name: 'Search · 2 filters' }).click();
  await expect(page.getByRole('link', { name: /Lathril/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Llanowar/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Back to search options' }).click();
  await page.getByRole('button', { name: 'Clear all' }).click();
  await expect(page.getByRole('button', { name: 'Search', exact: true })).toBeVisible();
});

test('T21, T25, T35 three-state colors, Within summary and live count', async ({ page }) => {
  await page.goto('/#/explorer/commanders');
  await expect(page.getByText('Any colors')).toBeVisible();
  const white = page.getByRole('button', { name: /^White:/ });
  await expect(white).toHaveAccessibleName('White: Excluded');
  await white.click();
  await expect(white).toHaveAccessibleName('White: Required');
  await expect(page.getByText(/Within W: must include W/)).toBeVisible();
  await page.getByRole('button', { name: /^Black:/ }).click();
  await page.getByRole('button', { name: /^Black:/ }).click();
  await expect(page.getByRole('button', { name: /^Black:/ })).toHaveAccessibleName('Black: Optional');
  await expect(page.getByRole('button', { name: /Show \d+ commanders?/ })).toBeVisible();
  await white.click(); await white.click();
  await expect(white).toHaveAccessibleName('White: Excluded');
});

test('T23 colorless + required color is blocked with an explanation', async ({ page }) => {
  await page.goto('/#/explorer/commanders');
  await page.getByRole('button', { name: /^White:/ }).click();
  await page.getByRole('button', { name: /^Colorless:/ }).click();
  await expect(page.getByRole('alert')).toContainText('Colorless can’t be required');
  await expect(page.getByRole('button', { name: 'Fix colors to search' })).toBeDisabled();
});

test('T27–T29 primary filters, Not yet evaluated group, secondary rules', async ({ page }) => {
  await page.goto('/#/explorer/commanders');
  await expect(page.getByLabel('Secondary (optional)')).toBeDisabled();
  await page.getByLabel('Primary').selectOption('tokens');
  await page.getByLabel('Secondary (optional)').selectOption('aristocrats');
  await expect(page.getByLabel('Secondary (optional)').locator('option[value="tokens"]')).toHaveCount(0);
  await page.getByLabel('Primary').selectOption('aristocrats');
  await expect(page.getByRole('status')).toContainText('Secondary playstyle cleared');
  await page.getByLabel('Primary').selectOption('tokens');
  await page.getByRole('button', { name: /Show \d+ commanders?/ }).click();
  await expect(page.getByRole('heading', { name: /Not yet evaluated/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Krenko/ })).toBeVisible();
});

test('T34 zero matches offer working relaxations', async ({ page }) => {
  await page.goto('/#/explorer/results?type=commanders&c=W!U!B!G!&p=aristocrats');
  await expect(page.getByText('No matches')).toBeVisible();
  await page.getByRole('button', { name: /Remove primary playstyle/ }).click();
  await expect(page.getByRole('link', { name: /Atraxa/ })).toBeVisible();
});

test('T15, T33, T38 Chaos opens a profile; reroll keeps constraints', async ({ page }) => {
  await page.goto('/#/explorer/commanders');
  await page.getByRole('button', { name: /^Red:/ }).click();
  await page.getByRole('button', { name: /Chaos — pick one/ }).click();
  await expect(page.getByRole('region', { name: 'Chaos selection' })).toBeVisible();
  for (let i = 0; i < 4; i++) {
    await expect(page).toHaveURL(/c=R(!|%21)/);
    await expect(page.getByText('Red').first()).toBeVisible(); // identity row
    await page.getByRole('button', { name: 'Reroll' }).click();
  }
  await expect(page.getByText(/1 of \d+ eligible commanders/)).toBeVisible();
  await page.getByRole('button', { name: 'Back to filters' }).click();
  await expect(page.getByRole('button', { name: /^Red:/ })).toHaveAccessibleName('Red: Required');
});

test('T40 image and text views show the same results in the same order', async ({ page }) => {
  await page.goto('/#/explorer/results?type=commanders&c=B?R?');
  // The image view's label adds “, not yet evaluated” for commanders without a profile; the names must match.
  const imageNames = await page.locator('.result-grid a').evaluateAll((as) => as.map((a) => a.getAttribute('aria-label')!.replace(/, not yet evaluated$/, '')));
  await page.getByRole('button', { name: 'View settings' }).click();
  await page.getByRole('button', { name: 'Text list' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  const textNames = await page.locator('.result-list .rr-name').allTextContents();
  expect(textNames).toEqual(imageNames);
});

test('T08, T10, T43 module switch and back restore results position', async ({ page }) => {
  await page.goto('/#/explorer/results?type=commanders');
  await page.locator('[data-anchor="saskia"]').scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 200);
  await page.waitForTimeout(300);
  await expect(page.getByRole('button', { name: 'Back to top' })).toBeVisible();
  const before = await page.locator('[data-anchor="saskia"]').evaluate((e) => Math.round(e.getBoundingClientRect().top));
  await openMenuTo(page, 'Rules');
  await expect(page.getByRole('heading', { name: 'Rules', level: 1 })).toBeVisible();
  await openMenuTo(page, 'Explorer');
  await expect(page).toHaveURL(/results\?type=commanders/);
  await page.waitForTimeout(200);
  const after = await page.locator('[data-anchor="saskia"]').evaluate((e) => Math.round(e.getBoundingClientRect().top));
  expect(Math.abs(after - before)).toBeLessThan(40);

  await page.locator('[data-anchor="saskia"] a').click();
  await expect(page.getByRole('heading', { name: 'Saskia the Unyielding' })).toBeVisible();
  await page.goBack();
  await page.waitForTimeout(200);
  const back = await page.locator('[data-anchor="saskia"]').evaluate((e) => Math.round(e.getBoundingClientRect().top));
  expect(Math.abs(back - before)).toBeLessThan(40);
});

test('T11 refresh keeps commander draft', async ({ page }) => {
  await page.goto('/#/explorer/commanders');
  await page.getByRole('button', { name: /^Green:/ }).click();
  await page.getByLabel('Primary').selectOption('counters');
  await page.reload();
  await expect(page.getByRole('button', { name: /^Green:/ })).toHaveAccessibleName('Green: Required');
  await expect(page.getByLabel('Primary')).toHaveValue('counters');
});

test('T45–T50 profile order, ineligible cards, unknown metrics, multi-face', async ({ page }) => {
  await page.goto('/#/explorer/card/krenko');
  const summaries = await page.locator('details > summary > span:first-child').allTextContents();
  expect(summaries).toEqual(['Card information', 'Commander Specs', 'Combos and interactions', 'Printings and collection', 'Rulings']);
  await expect(page.getByText('SAMPLE').first()).toBeVisible();
  await expect(page.getByText(/Without haste it makes its first tokens/)).toBeVisible();
  await expect(page.getByRole('button', { name: /Commander dependence/ })).toHaveCount(0);
  await expect(page.getByText('Reviewed', { exact: true })).toHaveCount(0);
  // Development notes show how each value was decided.
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('mtgc.dev.v1') ?? '{"state":{}}');
    s.state.devNotes = true;
    localStorage.setItem('mtgc.dev.v1', JSON.stringify(s));
  });
  await page.reload();
  await page.getByRole('button', { name: /Commander dependence/ }).click();
  await expect(page.getByText(/Confidence: Medium/)).toBeVisible();
  await expect(page.getByText(/Reviewed profile/)).toBeVisible();
  await page.goto('/#/explorer/card/jace-tms');
  await expect(page.getByRole('heading', { name: 'Jace, the Mind Sculptor' })).toBeVisible();
  await expect(page.getByText('Commander Specs')).toHaveCount(0);
  await page.goto('/#/explorer/card/valki');
  await expect(page.getByRole('heading', { name: /Back: Tibalt/ })).toBeVisible();
  await page.getByRole('button', { name: 'Show back face' }).click();
  await expect(page.locator('.profile-image .cf-name')).toHaveText('Tibalt, Cosmic Impostor');
  await page.goto('/#/explorer/card/omnath-mana');
  await expect(page.getByText('Not yet evaluated.')).toBeVisible();
});

test('T47, T58 owned icon; favorite cards appear on the Explorer screen', async ({ page }) => {
  await page.goto('/#/explorer/card/sol-ring');
  // Collection marker beside the image (owner, 14 Dec 2026): green circle, details under Printings.
  const marker = page.getByRole('button', { name: /In your collection: 3 copies/ });
  await expect(marker).toHaveText('3');
  await marker.click();
  await expect(page.getByText('Wanted by Sample deck C (Talrand) (Planning) — not reserved')).toBeVisible();
  await page.getByRole('button', { name: /Add Sol Ring to favorites/ }).click();
  await openMenuTo(page, 'Explorer');
  await expect(page.getByRole('region', { name: 'Favorite cards' }).getByRole('link', { name: 'Sol Ring' })).toBeVisible();
});

test('T58 unknown collection is not zero', async ({ page, context }) => {
  await context.clearCookies();
  await page.addInitScript(() => {
    const s = JSON.parse(localStorage.getItem('mtgc.dev.v1') ?? '{}');
    s.state = { ...s.state, collectionUnknown: true };
    localStorage.setItem('mtgc.dev.v1', JSON.stringify(s));
  });
  await page.goto('/#/explorer/card/krenko');
  await expect(page.getByRole('button', { name: /Collection status unknown/ })).toHaveText('?');
  await expect(page.getByText('Not owned')).toHaveCount(0);
});

test('T68–T69 error state keeps input and retry recovers', async ({ page }) => {
  await page.goto('/#/explorer/advanced');
  await page.getByLabel('Name contains').fill('dragon');
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('mtgc.dev.v1')!);
    s.state.failNextRequest = true;
    localStorage.setItem('mtgc.dev.v1', JSON.stringify(s));
  });
  await page.reload();
  await page.getByRole('button', { name: /Search · 1 filter/ }).click();
  await expect(page.getByRole('alert')).toContainText('Your input is kept');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('link', { name: /Ur-Dragon/ })).toBeVisible();
  await page.getByRole('button', { name: 'Back to search options' }).click();
  await expect(page.getByLabel('Name contains')).toHaveValue('dragon');
});

test('T03 no serious accessibility violations on main screens', async ({ page }) => {
  for (const path of ['/', '/#/explorer', '/#/explorer/advanced', '/#/explorer/commanders', '/#/explorer/results?type=commanders&c=W?U?', '/#/explorer/card/atraxa', '/#/rules?r=903.4', '/#/explorer/compare?ids=atraxa,omnath-mana,kozilek-gd']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(150);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const serious = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => `${path}: ${v.id} (${v.nodes.length})`)).toEqual([]);
  }
});

test('T02 keyboard can reach and use the color selector and Find', async ({ page }) => {
  await page.goto('/#/explorer/commanders');
  await page.getByRole('button', { name: /^White:/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: /^White:/ })).toHaveAccessibleName('White: Required');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: /^Blue:/ })).toBeFocused();
});

test('M7 sort by removal resilience lists High first, unknown last', async ({ page }) => {
  await page.goto('/#/explorer/results?type=commanders');
  await page.getByRole('button', { name: 'View settings' }).click();
  await page.getByRole('radio', { name: 'Text list' }).or(page.getByRole('button', { name: 'Text list' })).click();
  await page.getByLabel('Sort by').selectOption('resilience');
  await page.getByRole('button', { name: 'Done' }).click();
  const levels = await page.locator('.rr-spec').evaluateAll((els) => els.map((e) => e.querySelector('[role="img"]')?.getAttribute('aria-label') ?? null));
  const rank = (l: string | null) => (l === 'High' ? 0 : l === 'Medium' ? 1 : l === 'Low' ? 2 : 3);
  expect(levels.length).toBeGreaterThan(5);
  expect(levels[0]).toBe('High');
  expect(levels.map(rank)).toEqual([...levels.map(rank)].sort((a, b) => a - b));
});
