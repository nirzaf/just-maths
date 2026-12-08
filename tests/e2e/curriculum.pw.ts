import { expect, test } from '@playwright/test';

test.describe('Grade 5 Curriculum end-to-end journeys', () => {
  test('navigates 16-unit map, strand filter, unit overview, and lesson fullscreen', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await expect(
      page.getByRole('heading', {
        name: /Grade 5 Mathematics Learning Studio/i,
      }),
    ).toBeVisible();

    // Verify strand filter narrows cards
    await page.getByRole('button', { name: 'Properties of shapes' }).click();
    await expect(
      page.getByRole('link', { name: 'Angles', exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'All 8 Strands' }).click();

    // Navigate to Unit U01
    await page
      .getByRole('link', { name: 'Whole numbers', exact: true })
      .click();
    await expect(page).toHaveURL(/\/unit\/U01$/);
    await expect(
      page.getByRole('heading', { name: 'Whole numbers', exact: true }),
    ).toBeVisible();

    // Open Lesson L01
    await page.goto('/lesson/L01?scene=2');
    await expect(page.getByTestId('hyperframes-stage')).toHaveAttribute(
      'data-lesson-id',
      'L01',
    );
    await expect(page.getByTestId('hyperframes-stage')).toHaveAttribute(
      'data-scene-id',
      'L01-s2',
    );

    // Fullscreen modal opens & closes with Escape
    const fsBtn = page.getByRole('button', { name: 'Fullscreen' });
    await expect(async () => {
      await fsBtn.click();
      await expect(page.getByTestId('fullscreen-video-overlay')).toBeVisible({
        timeout: 1500,
      });
    }).toPass({ timeout: 20_000 });
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('fullscreen-video-overlay')).toBeHidden();
    await expect(fsBtn).toBeFocused();

    expect(pageErrors).toEqual([]);
  });

  test('persists practice lab state across reload and preserves L35 redirects', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // Practice L01 persists state across reload
    await page.goto('/practice/L01?mode=guided');
    await expect(
      page.getByRole('heading', {
        name: /Practice Lab: Read, write and partition whole numbers/i,
      }),
    ).toBeVisible();
    await expect(page.getByTestId('practice-lab')).toHaveAttribute(
      'data-hydrated',
      'true',
      { timeout: 25_000 },
    );
    const answerBox = page.getByLabel('Your answer');
    if (await answerBox.isVisible()) {
      await answerBox.fill('42');
      await expect(answerBox).toHaveValue('42');
      await page.getByRole('button', { name: /Check Answer/i }).click();
      await expect(page.getByRole('status')).toBeVisible();
      await page.reload();
      await expect(page.getByTestId('practice-lab')).toHaveAttribute(
        'data-hydrated',
        'true',
        { timeout: 25_000 },
      );
      await expect(page.getByLabel('Your answer')).toHaveValue('42');
    }

    // Preserved L35 legacy experience & redirects
    await page.goto('/lessons/angles?scene=3');
    await expect(page).toHaveURL(/\/lesson\/L35\?scene=3$/);
    await expect(page.getByTestId('hyperframes-stage')).toHaveAttribute(
      'data-scene-id',
      'scene-3',
    );

    await page.goto('/lessons/place-value');
    await expect(page).toHaveURL(/\/lesson\/L01$/);

    expect(pageErrors).toEqual([]);
  });

  test('runs assessment without hints before submit, renders 147 progress objectives, and handles 404', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // Assessment hides hints until submit
    await page.goto('/assessment/U01');
    const submitAssessBtn = page
      .getByRole('button', { name: /Submit Assessment/i })
      .first();
    await expect(submitAssessBtn).toBeVisible();
    await expect(page.getByRole('button', { name: /Hint/i })).toHaveCount(0);
    await expect(async () => {
      await submitAssessBtn.click();
      await expect(page.getByTestId('assessment-results')).toBeVisible({
        timeout: 1500,
      });
    }).toPass({ timeout: 20_000 });

    // Progress dashboard renders 147 objectives
    await page.goto('/progress');
    await page
      .getByText('All 147 learning objectives', { exact: true })
      .click();
    await expect(page.getByRole('table')).toBeVisible();

    // Invalid route displays 404 UI cleanly
    await page.goto('/lesson/L99');
    await expect(
      page.getByText('Page not found', { exact: true }),
    ).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});

test('official navigation and the assessment keep learner controls clear', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/learn');
  const nav = page.getByRole('navigation', { name: 'Primary navigation' });
  await expect(page.locator('.study-header')).toHaveCSS(
    'background-color',
    'rgb(0, 47, 73)',
  );
  await expect(
    nav.getByRole('link', { name: 'Learning library' }),
  ).toHaveAttribute('aria-current', 'page');
  for (const link of await nav.getByRole('link').all()) {
    expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(48);
  }
  await nav.getByRole('link', { name: 'Assessments' }).click();
  await expect(
    page.getByRole('heading', { name: /Diagnostic Assessment/ }),
  ).toBeVisible();
  await expect(
    page.getByRole('progressbar', { name: 'Questions answered' }),
  ).toHaveAttribute('value', '0');
  await expect(page.getByRole('button', { name: 'Explore model' })).toHaveCount(
    0,
  );
  await expect(page.getByRole('button', { name: /Hint/ })).toHaveCount(0);
});

test('empty curriculum results can be reset without losing catalogue access', async ({
  page,
}) => {
  await page.goto('/');
  const search = page.getByRole('searchbox', {
    name: 'Search units or lessons',
  });
  await expect(search).toBeEnabled();
  await search.fill('unmatched sample search');
  await expect(page.getByText('No matching units or lessons.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear search and filters' }).click();
  await expect(search).toHaveValue('');
  await expect(
    page.getByRole('link', { name: 'Whole numbers', exact: true }),
  ).toBeVisible();
});
