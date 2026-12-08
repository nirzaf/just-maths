import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const root = '/learn/year-4/viewer-fixture';
const lesson = root + '/paths/viewer-recorded';
const main = (page: Page) => page.getByRole('main');
const practice = (page: Page) =>
  page.getByRole('region', { name: 'Lesson viewer' });
const mode = (page: Page, name: string) =>
  practice(page).getByRole('button', { name, exact: true });
const question = (page: Page, index: number) =>
  practice(page)
    .getByRole('group', { name: 'Which is the best explanation?' })
    .nth(index);
const check = (page: Page, index: number) =>
  question(page, index).getByRole('button', { name: 'Check answer' });

async function enter(page: Page) {
  expect((await page.goto(lesson))?.status()).toBe(200);
  await expect(main(page).locator('[data-learning-ready]')).toBeVisible();
  await expect(
    main(page).getByText('In progress', { exact: true }),
  ).toBeVisible();
}

test.skip(
  process.env.E2E_LESSON_VIEWER !== '1',
  'Uses the temporary learning fixture.',
);

test('checks all five formats, persists feedback and completion, and shows rollups', async ({
  page,
}) => {
  await enter(page);
  await mode(page, 'Practise').focus();
  await page.keyboard.press('Enter');
  await expect(
    practice(page).getByRole('heading', { name: 'Practise what you learned' }),
  ).toBeVisible();

  const first = question(page, 0);
  await first.getByRole('radio', { name: 'The path has a gap' }).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await expect(check(page, 0)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(first.getByText('Hint:')).toBeVisible();
  expect((await page.reload())?.status()).toBe(200);
  await expect(first.getByText('Hint:')).toBeVisible();
  await first.getByRole('radio', { name: 'The path has a gap' }).check();
  await check(page, 0).click();
  await expect(first.getByText('Worked solution:')).toBeVisible();
  await first.getByRole('radio', { name: 'The path is complete' }).check();
  await check(page, 0).click();
  await expect(first.getByText('Correct.', { exact: false })).toBeVisible();
  await expect(practice(page).getByRole('progressbar')).toHaveAttribute(
    'value',
    '1',
  );

  await question(page, 1).getByRole('radio', { name: 'False' }).check();
  await check(page, 1).click();
  await question(page, 2)
    .getByRole('textbox', { name: 'Your answer' })
    .fill('  GAP  ');
  await check(page, 2).click();

  const matching = question(page, 3);
  await matching
    .getByRole('combobox', { name: 'The path is complete' })
    .selectOption('x');
  await matching
    .getByRole('combobox', { name: 'The path has a gap' })
    .selectOption('x');
  await check(page, 3).click();
  await expect(
    matching.getByText('Choose a different match', { exact: false }),
  ).toBeVisible();
  await expect(matching.getByText('Hint:')).toHaveCount(0);
  await matching
    .getByRole('combobox', { name: 'The path has a gap' })
    .selectOption('y');
  await check(page, 3).click();

  const up = question(page, 4).getByRole('button', {
    name: 'Move up: The path has a gap',
  });
  await up.focus();
  await page.keyboard.press('Enter');
  await expect(up).toBeFocused();
  await expect(
    question(page, 4)
      .getByRole('status')
      .filter({ hasText: 'moved to position 1 of 2' }),
  ).toBeVisible();
  await check(page, 4).click();
  await expect(
    practice(page).getByText('Completed', { exact: true }),
  ).toBeVisible();
  await expect(practice(page).getByRole('progressbar')).toHaveAttribute(
    'value',
    '5',
  );
  expect((await page.reload())?.status()).toBe(200);
  await expect(
    practice(page).getByText('Completed', { exact: true }),
  ).toBeVisible();

  await page.goto(root + '/paths');
  await expect(
    main(page).getByRole('link', {
      name: 'Follow a path Completed',
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    main(page).getByRole('link', {
      name: 'Follow a second path Not started',
      exact: true,
    }),
  ).toBeVisible();
  await page.goto(root);
  await expect(
    main(page).getByRole('link', {
      name: 'Paths 1 of 2 lessons complete',
      exact: true,
    }),
  ).toBeVisible();
  await page.goto('/learn/year-4');
  await expect(
    main(page).getByRole('link', {
      name: 'Viewer Fixture 1 of 2 lessons complete',
      exact: true,
    }),
  ).toBeVisible();
  await page.goto('/learn');
  await expect(
    main(page).getByRole('heading', { name: 'Continue learning' }),
  ).toBeVisible();
  await main(page).getByRole('link', { name: 'Follow a path' }).click();
  await expect(page).toHaveURL(new RegExp(lesson + '$'));
  await expect(mode(page, 'Practise')).toHaveAttribute('aria-pressed', 'true');
});

test('video resumes at saved position without autoplay', async ({ page }) => {
  await enter(page);
  await mode(page, 'Watch').click();
  await practice(page).getByText('Video transcript', { exact: true }).click();
  await practice(page).getByRole('button', { name: 'Jump to 0:12' }).click();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const state = localStorage.getItem(
          'studytomy.iprimary.progress.v1.lesson.viewer-recorded',
        );
        return state ? JSON.parse(state).position.videoMsByBlock.watch : null;
      }),
    )
    .toBe(12000);
  await page.reload();
  await expect(mode(page, 'Watch')).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(() =>
      practice(page)
        .locator('video')
        .evaluate((el) =>
          el instanceof HTMLVideoElement ? el.currentTime : null,
        ),
    )
    .toBeCloseTo(12);
  await expect(practice(page).locator('video')).toHaveJSProperty(
    'paused',
    true,
  );
});

test('storage denial leaves practice working with a visible warning', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Denied', 'SecurityError');
      },
    }),
  );
  await enter(page);
  await expect(
    practice(page).getByText('This browser couldn’t save progress.', {
      exact: false,
    }),
  ).toBeVisible();
  await mode(page, 'Practise').click();
  await question(page, 0)
    .getByRole('radio', { name: 'The path is complete' })
    .check();
  await check(page, 0).click();
  await expect(practice(page).getByRole('progressbar')).toHaveAttribute(
    'value',
    '1',
  );
});

for (const width of [320, 768, 1024, 1440]) {
  test(`practice fits and passes axe at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await enter(page);
    await mode(page, 'Practise').click();
    await expect(
      practice(page).getByRole('heading', {
        name: 'Practise what you learned',
      }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    const results = await new AxeBuilder({ page })
      .include('.ls-library')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
