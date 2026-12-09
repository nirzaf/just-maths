import { expect, test } from '@playwright/test';

test.describe('Multi-board Grade 4 & 5 Science learning journeys', () => {
  test('switches boards, navigates Cambridge Stage 4 storyboard lesson, completes checkpoint and practice', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/learn');
    await expect(page.locator('[data-learning-ready="true"]')).toBeVisible();

    // Filter to Cambridge Primary 0097
    await page
      .getByRole('button', { name: 'Cambridge Primary 0097', exact: true })
      .click();
    await expect(page).toHaveURL(/board=cambridge-primary/);
    await expect(page.getByRole('link', { name: /Stage 4/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Stage 5/i })).toBeVisible();

    // Filter to Pearson Edexcel iPrimary and Grade 5
    await page
      .getByRole('button', { name: 'Edexcel iPrimary', exact: true })
      .click();
    await expect(page).toHaveURL(/board=edexcel-iprimary/);
    await page.getByRole('button', { name: 'Grade 5', exact: true }).click();
    await expect(page).toHaveURL(/board=edexcel-iprimary/);
    await expect(page).toHaveURL(/grade=(?:%22)?5/);

    // Navigate directly to a Cambridge Stage 4 storyboard lesson via 5-segment route
    await page.goto(
      '/learn/cambridge-primary/stage-4/science/s4-electricity/s4-cambridge-circuits-conductors',
    );
    await expect(page.locator('[data-learning-ready="true"]')).toBeVisible();
    await expect(
      page.getByRole('heading', {
        name: 'Complete circuits, switches and conductors',
      }),
    ).toBeVisible();

    // Switch to Watch mode (SVG Storyboard Player) and interact with checkpoint
    await page.getByRole('button', { name: 'Watch', exact: true }).click();
    await expect(page.locator('.ls-storyboard-svg')).toBeVisible();
    await page.getByRole('button', { name: 'Next scene', exact: true }).click();
    await expect(
      page.getByRole('region', { name: 'Prediction checkpoint' }),
    ).toBeVisible();
    await page
      .getByRole('button', {
        name: 'The lamp turns off because wood is an insulator',
      })
      .click();
    await expect(
      page.getByText(/Dry wood is an electrical insulator/i),
    ).toBeVisible();

    // Switch to Practise mode and answer a True/False check
    await page.getByRole('button', { name: 'Practise', exact: true }).click();
    const tfLegend = page.locator('legend', {
      hasText:
        'True or false: An open switch creates a gap that stops electricity flowing anywhere in a simple loop.',
    });
    const tfCard = tfLegend.locator('xpath=ancestor::form[1]');
    await tfCard.getByLabel('True', { exact: true }).check();
    await tfCard.getByRole('button', { name: 'Check answer' }).click();
    await expect(tfCard.getByText(/Correct\./)).toBeVisible();

    // Reload and verify persisted progress count
    await page.reload();
    await expect(page.locator('[data-learning-ready="true"]')).toBeVisible();
    await expect(page.getByText('1 of 6 complete')).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
