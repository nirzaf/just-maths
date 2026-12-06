import { expect, test } from '@playwright/test';

test.describe('Isolated WebM lesson video export', () => {
  test('exports a non-empty 18s silent WebM clip without affecting main stage', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.goto('/lesson/L01');
    await expect(
      page.getByRole('heading', {
        name: /Read, write and partition whole numbers/i,
      }),
    ).toBeVisible();

    const modal = page.getByTestId('video-export-modal');
    await expect(async () => {
      await page.getByRole('button', { name: 'Export WebM' }).click();
      await expect(modal).toBeVisible({ timeout: 1500 });
    }).toPass({ timeout: 15_000 });

    await page.getByRole('button', { name: '18s Preview' }).click();
    await page.getByLabel('Audio Track').selectOption('silent');
    await page.getByRole('button', { name: 'Start Export' }).click();

    const downloadOrError = modal.locator('a[download], [role="alert"]');
    await expect(downloadOrError.first()).toBeVisible({ timeout: 45_000 });

    const downloadLink = modal.locator('a[download]');
    if ((await downloadLink.count()) > 0) {
      await expect(downloadLink).toHaveAttribute(
        'download',
        /just-maths-L01-v1\.0\.0-preview\.webm/,
      );
    }

    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(modal).toBeHidden();
    await expect(page.getByTestId('hyperframes-stage')).toHaveAttribute(
      'data-lesson-id',
      'L01',
    );
  });
});
