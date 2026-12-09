import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const samples = [
  {
    route: '/learn/year-4/maths/fractions/y4-compare-fractions',
    title: 'Compare fractions with the same denominator',
  },
  {
    route: '/learn/year-4/science/states-of-matter/y4-water-states',
    title: 'How water changes state',
  },
  {
    route: '/learn/year-5/maths/angles/y5-measuring-angles',
    title: 'Measure and draw acute angles',
  },
  {
    route: '/learn/year-5/science/plant-adaptations/y5-plant-adaptations',
    title: 'How plants suit their habitats',
  },
  {
    route: '/learn/year-5/science/forces/y5-friction',
    title: 'Friction: test two surfaces (prior-learning recap)',
  },
];

const sampleWidths = [320, 768, 1024, 1440, 390];

for (const [index, sample] of samples.entries()) {
  test(`published sample data supports all four modes: ${sample.title}`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: sampleWidths[index],
      height: 960,
    });
    expect((await page.goto(sample.route))?.status()).toBe(200);
    await expect(page.locator('[data-learning-ready]')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: sample.title, level: 1 }),
    ).toBeVisible();
    const viewer = page.getByRole('region', { name: 'Lesson viewer' });
    await expect(
      viewer.getByRole('heading', { name: 'Read the lesson' }),
    ).toBeVisible();
    const examples = viewer.locator('.ls-reading-block').filter({
      has: page.getByRole('button', { name: 'Show next step', exact: true }),
    });
    await expect(examples).toHaveCount(2);
    for (const example of await examples.all()) {
      await expect(example.getByRole('status')).toHaveText(
        /^0 of [2-9] steps shown\.$/,
      );
      await example.getByRole('button', { name: 'Show next step' }).click();
      await expect(example.getByRole('status')).toHaveText(
        /^1 of [2-9] steps shown\.$/,
      );
    }
    await expect(
      viewer.getByRole('heading', { name: 'Three things to remember' }),
    ).toBeVisible();
    await viewer.getByRole('button', { name: 'Watch' }).click();
    const video = viewer.locator('video');
    await expect(
      viewer.getByRole('button', { name: 'Play video' }),
    ).toBeEnabled({ timeout: 15_000 });
    await expect(video).toHaveJSProperty('paused', true);
    await viewer.getByRole('button', { name: 'Captions' }).click();
    await expect
      .poll(() =>
        video.evaluate((item) =>
          item instanceof HTMLVideoElement
            ? item.textTracks[0].cues?.length
            : 0,
        ),
      )
      .toBeGreaterThanOrEqual(4);
    await viewer.getByRole('button', { name: 'Play video' }).click();
    await expect(video).toHaveJSProperty('paused', false);
    await expect
      .poll(() =>
        video.evaluate((item) =>
          item instanceof HTMLVideoElement ? item.currentTime : 0,
        ),
      )
      .toBeGreaterThan(0.2);
    await viewer.getByRole('button', { name: 'Listen' }).click();
    await expect(video).toHaveJSProperty('paused', true);
    const audio = viewer.locator('audio');
    await expect(audio).toHaveJSProperty('paused', true);
    await viewer.getByRole('button', { name: 'Replay this section' }).click();
    await expect(audio).toHaveJSProperty('paused', false);
    await expect
      .poll(() =>
        audio.evaluate((item) =>
          item instanceof HTMLAudioElement ? item.currentTime : 0,
        ),
      )
      .toBeGreaterThan(0.2);
    await viewer.getByRole('button', { name: 'Practise' }).click();
    await expect(audio).toHaveJSProperty('paused', true);
    await expect(
      viewer.getByRole('button', { name: 'Check answer' }),
    ).toHaveCount(5);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(sampleWidths[index]);
    const scan = await new AxeBuilder({ page })
      .include('.ls-library')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(scan.violations).toEqual([]);
  });
}

test('a learner can open the same friction recap with saved progress after visiting plant adaptations', async ({
  page,
}) => {
  const key = 'studytomy.iprimary.progress.v1.lesson.y5-friction';
  const previous = {
    schemaVersion: 1,
    lessonId: 'y5-friction',
    contentVersion: 1,
    assessmentVersion: 1,
    state: 'in_progress',
    mode: 'practise',
    correctRequiredCheckIds: ['friction-direction'],
    checks: { 'friction-direction': { wrong: 1, last: 'correct' } },
    position: { videoMsByBlock: { watch: 6000 }, audioMs: 4000 },
  };
  await page.goto('/learn/year-5/science');
  await expect(
    page.locator('a[href="/learn/year-5/science/plant-adaptations"]'),
  ).toBeVisible();
  await page.evaluate(
    ({ key, previous }) => localStorage.setItem(key, JSON.stringify(previous)),
    { key, previous },
  );
  await page
    .locator('a[href="/learn/year-5/science/plant-adaptations"]')
    .click();
  await page
    .locator(
      'a[href="/learn/year-5/science/plant-adaptations/y5-plant-adaptations"]',
    )
    .click();
  await expect(
    page.getByRole('heading', {
      name: 'How plants suit their habitats',
      level: 1,
    }),
  ).toBeVisible();
  await page.goto('/learn/year-5/science/forces/y5-friction');
  await expect(
    page.getByRole('heading', {
      name: 'Friction: test two surfaces (prior-learning recap)',
      level: 1,
    }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole('heading', {
      name: 'Friction: test two surfaces (prior-learning recap)',
      level: 1,
    }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) ?? 'null'),
      key,
    ),
  ).toEqual(previous);
});
