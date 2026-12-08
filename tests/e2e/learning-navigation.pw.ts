import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('learn is discoverable, works with keyboard, and preserves Grade 5 Maths', async ({
  page,
}) => {
  await page.goto('/');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Primary navigation' })
    .getByRole('link', { name: 'Learning library' })
    .click();
  await expect(
    main.getByRole('heading', { name: 'Learning library' }),
  ).toBeVisible();
  await expect(main.locator('[data-learning-ready]')).toBeVisible();
  const year = main.getByRole('link', { name: 'Year 5' });
  await year.focus();
  await page.keyboard.press('Enter');
  const title = main.getByRole('heading', { name: 'Year 5', exact: true });
  await expect(title).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(
    main.getByRole('link', { name: /^Maths 0 of 1 lessons complete$/ }),
  ).toBeFocused();
  await main
    .getByRole('link', { name: /^Maths 0 of 1 lessons complete$/ })
    .press('Enter');
  await expect(
    main.getByRole('link', { name: /^Angles/ }).first(),
  ).toBeVisible();
  const original = main.getByRole('region', {
    name: 'Full Year 5 Maths and Practice Lab',
  });
  await expect(original.locator('details')).toHaveCount(16);
  await expect(original.locator('a[href^="/lesson/"]')).toHaveCount(48);
  await expect(original.locator('a[href^="/practice/"]')).toHaveCount(48);
  const firstUnit = original.locator('details').first();
  await firstUnit.locator('summary').press('Enter');
  await expect(firstUnit.locator('a[href="/practice/L01"]')).toBeVisible();
  await expect(
    main
      .getByRole('navigation', { name: 'Breadcrumb' })
      .locator('[aria-current="page"]'),
  ).toHaveText('Maths');
  await main
    .getByRole('link', { name: 'Open the existing Grade 5 Maths library' })
    .click();
  await expect(page).toHaveURL(/\/$/);
  expect((await page.goto('/unit/U01'))?.status()).toBe(200);
  expect((await page.goto('/lesson/L01'))?.status()).toBe(200);
});

test('an unknown address returns a helpful 404 on a direct request', async ({
  page,
}) => {
  const response = await page.goto('/learn/year-4/science/unknown');
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole('heading', { name: 'We couldn’t find that page' }),
  ).toBeVisible();
  await page
    .getByRole('link', { name: 'Back to the learning library' })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Learning library' }),
  ).toBeVisible();
});

for (const width of [320, 768, 1024, 1440]) {
  test(`learning subject layout and axe at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/learn/year-4');
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Year 4' })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    for (const anchor of await main.getByRole('link').all()) {
      expect((await anchor.boundingBox())?.height).toBeGreaterThanOrEqual(48);
    }
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}

test('a single fixture JSON adds a real subject through lesson navigation', async ({
  browser,
  baseURL,
}) => {
  test.skip(
    process.env.E2E_LEARNING_FIXTURE !== '1',
    'Run with the documented data-only fixture.',
  );
  const page = await browser.newPage({
    baseURL,
    hasTouch: true,
    viewport: { width: 768, height: 1024 },
  });
  try {
    await page.goto('/learn/year-4');
    const main = page.getByRole('main');
    await expect(main.locator('[data-learning-ready]')).toBeVisible();
    await main.getByRole('link', { name: 'Navigation Fixture' }).tap();
    await main.getByRole('link', { name: 'Paths' }).tap();
    await main.getByRole('link', { name: /^Follow a path(?: |$)/ }).tap();
    await expect(
      main.getByText('Tell a complete path from one with a gap.'),
    ).toBeVisible();
    await expect(
      main.getByRole('heading', { name: 'Follow a path', level: 1 }),
    ).toBeFocused();
    await main.getByRole('link', { name: 'Next: Follow a second path' }).tap();
    await main.getByRole('link', { name: 'Next: Follow a route' }).tap();
    expect((await page.reload())?.status()).toBe(200);
    await expect(
      main.getByRole('heading', { name: 'Follow a route' }),
    ).toBeVisible();
    await main
      .getByRole('link', { name: 'Previous: Follow a second path' })
      .tap();
    await expect(
      main.getByRole('heading', { name: 'Follow a second path' }),
    ).toBeVisible();
  } finally {
    await page.close();
  }
});
