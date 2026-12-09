import { expect, test } from '@playwright/test';

const origin = 'https://practice.studytomy.com';
const sample = '/learn/year-4/science/states-of-matter/y4-water-states';

test('public search discovery works without running client JavaScript', async ({
  request,
}) => {
  const robots = await request.get('/robots.txt');
  expect(robots.ok()).toBe(true);
  expect(await robots.text()).toContain('Sitemap: ' + origin + '/sitemap.xml');

  const response = await request.get('/sitemap.xml');
  expect(response.ok()).toBe(true);
  expect(response.headers()['content-type']).toContain('application/xml');
  const xml = await response.text();
  const urls = Array.from(
    xml.matchAll(/<loc>([^<]+)<\/loc>/g),
    (match) => match[1],
  );
  expect(urls).toContain(origin + '/learn');
  expect(urls).toContain(origin + sample);
  expect(urls).toContain(origin + '/learn/year-5/science/forces/y5-friction');
  expect(new Set(urls).size).toBe(urls.length);

  let sawMathsUrl = false;
  let sawLibraryUrl = false;
  for (const url of urls) {
    expect(new URL(url).origin).toBe(origin);
    const path = new URL(url).pathname;
    if (/^\/(?:unit|lesson)\//.test(path) || path === '/') {
      sawMathsUrl = true;
    } else if (/^\/learn(?:\/|$)/.test(path)) {
      sawLibraryUrl = true;
    } else {
      throw new Error(`Unexpected sitemap path: ${path}`);
    }
    expect(path).not.toMatch(/^\/(?:progress|practice|assessment|api)(?:\/|$)/);
    const page = await request.get(path);
    expect(page.status()).toBe(200);
    const html = await page.text();
    expect(html).toContain('rel="canonical" href="' + url + '"');
    expect(html).not.toContain('content="noindex, follow"');
    expect(html).not.toContain('content="noindex, nofollow"');
  }
  expect(sawMathsUrl).toBe(true);
  expect(sawLibraryUrl).toBe(true);
  const lesson = await request.get(sample + '?ref=sample');
  const html = await lesson.text();
  expect(html).toMatch(/<h1[^>]*>How water changes state<\/h1>/);
  expect(html).toContain('rel="canonical" href="' + origin + sample + '"');
  expect(html).toContain('property="og:url" content="' + origin + sample + '"');
  expect(html).toContain('What you will learn');
});

test('progress and formal checks are not search landing pages', async ({
  request,
}) => {
  const diagResponse = await request.get('/assessment/diagnostic');
  expect(diagResponse.ok()).toBe(true);
  expect(await diagResponse.text()).toContain(
    'name="robots" content="noindex, follow"',
  );
  const progressResponse = await request.get('/progress');
  expect(progressResponse.ok()).toBe(true);
  expect(await progressResponse.text()).toContain(
    'name="robots" content="noindex, nofollow"',
  );
  expect((await request.get('/learn/year-4/science/not-a-unit')).status()).toBe(
    404,
  );
});
