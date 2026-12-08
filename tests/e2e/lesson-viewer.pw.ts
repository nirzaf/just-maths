import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const fixture = '/learn/year-4/viewer-fixture/paths/';
const viewer = (page: Page) =>
  page.getByRole('region', { name: 'Lesson viewer' });
const mode = (page: Page, name: string) =>
  viewer(page).getByRole('button', { name, exact: true });

async function enter(page: Page, lesson = 'viewer-recorded') {
  expect((await page.goto(fixture + lesson))?.status()).toBe(200);
  await expect(page.locator('[data-learning-ready]')).toBeVisible();
}

test.skip(
  process.env.E2E_LESSON_VIEWER !== '1',
  'Use the local synthetic media fixture runner.',
);

test('Watch: lazy video, rewind, speed, captions and pause on mode change', async ({
  page,
}) => {
  const mediaRequests: string[] = [];
  page.on('request', (request) => {
    if (
      request.url().startsWith('http') &&
      /\.(webm|wav|vtt)$/.test(request.url())
    )
      mediaRequests.push(request.url());
  });
  await enter(page);
  await expect(
    viewer(page).getByRole('heading', { name: 'Read the lesson' }),
  ).toBeVisible();
  expect(mediaRequests).toEqual([]);
  await mode(page, 'Watch').focus();
  await page.keyboard.press('Enter');
  const video = viewer(page).locator('video');
  await expect(video).toHaveJSProperty('paused', true);
  await expect(mode(page, 'Play video')).toBeEnabled();
  await viewer(page).getByText('Video transcript', { exact: true }).click();
  await viewer(page).getByRole('button', { name: 'Jump to 0:12' }).click();
  await expect
    .poll(() =>
      video.evaluate((element) =>
        element instanceof HTMLVideoElement ? element.currentTime : null,
      ),
    )
    .toBeCloseTo(12);
  await mode(page, 'Back 10 seconds').click();
  await expect
    .poll(() =>
      video.evaluate((element) =>
        element instanceof HTMLVideoElement ? element.currentTime : null,
      ),
    )
    .toBeCloseTo(2);
  await viewer(page).getByLabel('Video speed').selectOption('1.25');
  await expect(video).toHaveJSProperty('playbackRate', 1.25);
  await mode(page, 'Captions').click();
  await expect
    .poll(() =>
      video.evaluate((element) =>
        element instanceof HTMLVideoElement
          ? element.textTracks[0].cues?.length
          : null,
      ),
    )
    .toBe(2);
  await expect
    .poll(() =>
      video.evaluate((element) =>
        element instanceof HTMLVideoElement ? element.textTracks[0].mode : null,
      ),
    )
    .toBe('showing');
  await mode(page, 'Mute video').click();
  await expect(video).toHaveJSProperty('muted', true);
  await mode(page, 'Play video').click();
  await expect(video).toHaveJSProperty('paused', false);
  await mode(page, 'Listen').click();
  await expect(video).toHaveJSProperty('paused', true);
  const pausedAt = await video.evaluate((element) =>
    element instanceof HTMLVideoElement ? element.currentTime : null,
  );
  const audio = viewer(page).locator('audio');
  await expect(audio).toHaveJSProperty('paused', true);
  await mode(page, 'Section 2').click();
  await expect(
    viewer(page).locator('li[aria-current="true"]', {
      hasText: 'Trace the line to its end.',
    }),
  ).toBeVisible();
  await mode(page, 'Replay this section').click();
  await expect(audio).toHaveJSProperty('paused', false);
  await viewer(page).getByLabel('Narration speed').selectOption('0.75');
  await expect(audio).toHaveJSProperty('playbackRate', 0.75);
  await mode(page, 'Watch').click();
  await expect(audio).toHaveJSProperty('paused', true);
  await expect(video).toHaveJSProperty('paused', true);
  await expect
    .poll(() =>
      video.evaluate((element) =>
        element instanceof HTMLVideoElement ? element.currentTime : null,
      ),
    )
    .toBeCloseTo(pausedAt ?? -1);
});

test('Watch can open and exit fullscreen in Chromium', async ({ page }) => {
  await enter(page);
  await mode(page, 'Watch').click();
  await expect(mode(page, 'Play video')).toBeEnabled();
  await mode(page, 'Full screen').click();
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement?.tagName))
    .toBe('VIDEO');
  await page.evaluate(() => document.exitFullscreen());
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement))
    .toBeNull();
});

test('Read: ordered examples, touch targets, and no loss of revealed steps across modes', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    hasTouch: true,
    viewport: { width: 768, height: 1024 },
  });
  try {
    await enter(page);
    await expect(
      viewer(page).getByText('Follow the line from its start.'),
    ).toHaveCount(0);
    await mode(page, 'Show next step').tap();
    await expect(
      viewer(page).getByText('Follow the line from its start.'),
    ).toBeVisible();
    await mode(page, 'Watch').tap();
    await mode(page, 'Read').tap();
    await expect(
      viewer(page).getByText('Follow the line from its start.'),
    ).toBeVisible();
    await mode(page, 'Hide steps').tap();
    await expect(mode(page, 'Show next step')).toBeFocused();
    await expect(
      viewer(page).getByText('Follow the line from its start.'),
    ).toHaveCount(0);
    await expect(
      viewer(page).getByText('A way from one place to another.'),
    ).toBeVisible();
  } finally {
    await page.close();
  }
});

test('blocked media and absent local speech keep both transcripts and reading available', async ({
  page,
}) => {
  await page.route('**/lesson-viewer-fixture/clip.webm', (route) =>
    route.abort(),
  );
  await page.route('**/lesson-viewer-fixture/narration.wav', (route) =>
    route.abort(),
  );
  await page.addInitScript(() => {
    Object.defineProperty(speechSynthesis, 'getVoices', {
      value: () => [{ localService: false, lang: 'en-GB' }],
    });
  });
  await enter(page);
  await mode(page, 'Watch').click();
  await expect(viewer(page).getByText('Video could not load')).toBeVisible();
  await viewer(page).getByText('Video transcript', { exact: true }).click();
  await expect(
    viewer(page)
      .getByText('Trace the line to its end.')
      .filter({ visible: true }),
  ).toBeVisible();
  await mode(page, 'Switch to read').click();
  await expect(mode(page, 'Read')).toBeFocused();
  await mode(page, 'Listen').click();
  await expect(
    viewer(page).getByText('Recorded narration could not load.'),
  ).toBeVisible();
  await expect(
    viewer(page).getByText('On-device narration is not available.', {
      exact: false,
    }),
  ).toBeVisible();
  await expect(
    viewer(page)
      .getByText('Trace the line to its end.')
      .filter({ visible: true }),
  ).toBeVisible();
  await expect(mode(page, 'Play reading')).toHaveCount(0);
});

test('device voice calls are local-only and speech is cancelled on mode switch', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(speechSynthesis, 'getVoices', {
      value: () => [{ localService: true, lang: 'en-GB' }],
    });
    const FakeUtterance = function (this: { text: string }, text: string) {
      this.text = text;
    };
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: FakeUtterance,
    });
    Object.defineProperty(speechSynthesis, 'speak', {
      value: (item: SpeechSynthesisUtterance) => {
        document.documentElement.dataset.spoken = item.text;
        document.documentElement.dataset.voice = item.voice?.lang ?? '';
      },
    });
    Object.defineProperty(speechSynthesis, 'cancel', {
      value: () => {
        document.documentElement.dataset.spoken = '';
      },
    });
  });
  await enter(page, 'viewer-fallback');
  await mode(page, 'Hear Path').click();
  await expect(page.locator('html')).toHaveAttribute('data-spoken', 'Path');
  await mode(page, 'Listen').click();
  await expect(page.locator('html')).toHaveAttribute('data-spoken', '');
  await mode(page, 'Play reading').click();
  await expect(page.locator('html')).toHaveAttribute('data-voice', 'en-GB');
  await expect(page.locator('html')).toHaveAttribute(
    'data-spoken',
    'A complete path has no gaps.',
  );
  await mode(page, 'Pause reading').click();
  await expect(page.locator('html')).toHaveAttribute('data-spoken', '');
  await mode(page, 'Section 2').click();
  await mode(page, 'Replay this section').click();
  await expect(page.locator('html')).toHaveAttribute(
    'data-spoken',
    'Trace the line to its end.',
  );
  await mode(page, 'Watch').click();
  await expect(page.locator('html')).toHaveAttribute('data-spoken', '');
  await expect(
    viewer(page).getByText('This video is not ready yet'),
  ).toBeVisible();
});

for (const width of [320, 768, 1024, 1440]) {
  test(`viewer layout and axe at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await enter(page);
    for (const name of ['Watch', 'Listen', 'Read']) {
      await mode(page, name).click();
      await expect(mode(page, name)).toHaveAttribute('aria-pressed', 'true');
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      const result = await new AxeBuilder({ page })
        .include('.ls-library')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(result.violations).toEqual([]);
    }
  });
}
