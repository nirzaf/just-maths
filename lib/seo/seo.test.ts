import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { curriculumManifest } from '../curriculum/manifest';
import { fileLearningRepository } from '../iprimary/files';
import { buildLearningNavigation } from '../iprimary/navigation';
import {
  breadcrumbJsonLd,
  itemListJsonLd,
  learningResourceJsonLd,
  organizationJsonLd,
  websiteJsonLd,
} from './jsonld';
import { buildLlmsFullTxt, buildLlmsTxt } from './llms';
import { learningRouteHead } from './learn-head';
import {
  CONTENT_LAST_MODIFIED,
  SITE_ORIGIN,
  absoluteUrl,
  normalizeCanonicalPath,
  seo,
} from './metadata';
import { allPublicIndexableUrls, buildSiteSitemap } from './sitemap';

test('canonical URL helper normalizes paths safely', () => {
  assert.equal(normalizeCanonicalPath('/'), '/');
  assert.equal(normalizeCanonicalPath('/unit/U01/'), '/unit/U01');
  assert.equal(normalizeCanonicalPath('lesson/L01?scene=2#top'), '/lesson/L01');
  assert.equal(absoluteUrl('/'), `${SITE_ORIGIN}/`);
  assert.equal(absoluteUrl('/unit/U01/'), `${SITE_ORIGIN}/unit/U01`);
});

test('seo helper emits meta tags, canonical link, robots, and JSON-LD scripts', () => {
  const payload = seo({
    title: 'Whole numbers – Year 5 Maths Unit | Studytomy',
    description: 'Year 5 Maths U01: Whole numbers with 3 lessons.',
    path: '/unit/U01',
    jsonLd: [
      breadcrumbJsonLd([
        { name: 'Year 5 Maths', path: '/' },
        { name: 'U01: Whole numbers', path: '/unit/U01' },
      ]),
    ],
  });

  assert.equal(payload.links[0]?.rel, 'canonical');
  assert.equal(payload.links[0]?.href, `${SITE_ORIGIN}/unit/U01`);
  assert.ok(
    payload.meta.some(
      (tag) =>
        'name' in tag &&
        tag.name === 'robots' &&
        tag.content === 'index, follow',
    ),
  );
  assert.ok(
    payload.meta.some(
      (tag) =>
        'property' in tag &&
        tag.property === 'og:url' &&
        tag.content === `${SITE_ORIGIN}/unit/U01`,
    ),
  );
  assert.equal(payload.scripts?.length, 1);
  const parsed = JSON.parse(String(payload.scripts?.[0]?.children ?? '{}'));
  assert.equal(parsed['@type'], 'BreadcrumbList');
  assert.equal(parsed['@context'], 'https://schema.org');
});

test('Year 5 Maths units and lessons have clean unique titles without leftover labels', () => {
  const unitTitles = curriculumManifest.units.map((u) => u.title);
  assert.equal(new Set(unitTitles).size, curriculumManifest.units.length);

  const lessonTitles = curriculumManifest.lessons.map((l) => l.title);
  assert.equal(new Set(lessonTitles).size, curriculumManifest.lessons.length);

  const l35 = curriculumManifest.lessons.find((l) => l.id === 'L35');
  assert.equal(l35?.title, 'Angles');
  assert.ok(
    curriculumManifest.lessons.every(
      (l) =>
        !/migrated reference lesson/i.test(`${l.title} ${l.shortDescription}`),
    ),
  );
});

test('combined sitemap includes Maths and Learning Library URLs and excludes noindex paths', async () => {
  const catalogue = await fileLearningRepository(
    'content/iprimary',
    'public',
  ).load();
  const urls = allPublicIndexableUrls(catalogue);
  assert.equal(new Set(urls).size, urls.length);
  assert.ok(urls.includes(`${SITE_ORIGIN}/`));
  assert.ok(urls.includes(`${SITE_ORIGIN}/unit/U01`));
  assert.ok(urls.includes(`${SITE_ORIGIN}/lesson/L01`));
  assert.ok(urls.includes(`${SITE_ORIGIN}/learn`));
  assert.ok(urls.some((url) => url.startsWith(`${SITE_ORIGIN}/learn/`)));
  assert.ok(
    urls.every(
      (url) =>
        !/\/(?:progress|practice|assessment|api)(?:\/|$)/.test(
          new URL(url).pathname,
        ),
    ),
  );

  const xml = buildSiteSitemap(catalogue);
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(xml.includes(`<lastmod>${CONTENT_LAST_MODIFIED}</lastmod>`));
  assert.equal(xml.match(/<loc>/g)?.length, urls.length);
});

test('robots.txt allows search and AI crawlers while blocking /progress and /api/', async () => {
  const robots = await readFile('public/robots.txt', 'utf8');
  for (const agent of [
    'Googlebot',
    'Bingbot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'GPTBot',
    'Claude-SearchBot',
    'Claude-User',
    'ClaudeBot',
    'PerplexityBot',
    'Google-Extended',
    'Applebot-Extended',
    'CCBot',
  ]) {
    assert.ok(
      robots.includes(`User-agent: ${agent}`),
      `Expected ${agent} in robots.txt`,
    );
  }
  assert.ok(robots.includes('Disallow: /progress'));
  assert.ok(robots.includes('Disallow: /api/'));
  assert.ok(robots.includes(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`));
});

test('JSON-LD builders emit valid Schema.org payloads without fabricated claims', () => {
  const org = organizationJsonLd();
  const site = websiteJsonLd();
  const list = itemListJsonLd({
    idSuffix: 'units',
    name: 'Units',
    description: 'Unit list',
    path: '/',
    items: [{ name: 'Whole numbers', path: '/unit/U01' }],
  });
  const resource = learningResourceJsonLd({
    title: 'Whole numbers',
    description: 'Read, write, and compare numbers up to 1,000,000.',
    path: '/lesson/L01',
    educationalLevel: 'Year 5 (Grade 5) Primary Maths',
    teaches: ['Read and write numbers up to 1,000,000'],
    partOfName: 'U01: Whole numbers',
    partOfPath: '/unit/U01',
  });

  for (const doc of [org, site, list, resource]) {
    assert.equal(doc['@context'], 'https://schema.org');
    assert.ok(doc['@type']);
    assert.ok(doc['@id']);
    assert.equal('aggregateRating' in doc, false);
    assert.equal('email' in doc, false);
    assert.equal('telephone' in doc, false);
  }
});

test('learningRouteHead sets distinct library head and attaches LearningResource JSON-LD for lessons', async () => {
  const catalogue = await fileLearningRepository(
    'content/iprimary',
    'public',
  ).load();
  const rootNav = buildLearningNavigation(catalogue, '');
  assert.ok(rootNav);
  const rootHead = learningRouteHead({ ...rootNav, indexable: true }, '');
  assert.equal(rootHead.links[0]?.href, `${SITE_ORIGIN}/learn`);

  const lessonPath = 'year-4/science/states-of-matter/y4-water-states';
  const lessonNav = buildLearningNavigation(catalogue, lessonPath);
  assert.ok(lessonNav);
  const lessonHead = learningRouteHead(
    { ...lessonNav, indexable: true },
    lessonPath,
  );
  assert.equal(lessonHead.links[0]?.href, `${SITE_ORIGIN}/learn/${lessonPath}`);
  assert.equal(lessonHead.scripts?.length, 2);
  const crumbs = JSON.parse(String(lessonHead.scripts?.[0]?.children ?? '{}'));
  assert.equal(crumbs['@type'], 'BreadcrumbList');
  const crumbItems = crumbs.itemListElement.map(
    (el: { item: string }) => el.item,
  );
  assert.equal(
    new Set(crumbItems).size,
    crumbItems.length,
    'BreadcrumbList should not duplicate the current lesson item',
  );
  const resource = JSON.parse(
    String(lessonHead.scripts?.[1]?.children ?? '{}'),
  );
  assert.equal(resource['@type'], 'LearningResource');
  assert.equal(resource.isAccessibleForFree, true);
  assert.equal(
    resource.isPartOf?.url,
    `${SITE_ORIGIN}/learn/year-4/science/states-of-matter`,
  );
});

test('llms.txt and llms-full.txt expose AI discovery index, strands, units, and lessons', async () => {
  const catalogue = await fileLearningRepository(
    'content/iprimary',
    'public',
  ).load();
  const concise = buildLlmsTxt(catalogue);
  assert.ok(concise.includes('# Studytomy'));
  assert.ok(concise.includes(`${SITE_ORIGIN}/.well-known/search?q={query}`));
  assert.ok(concise.includes(`${SITE_ORIGIN}/sitemap.xml`));
  assert.ok(concise.includes(`${SITE_ORIGIN}/unit/U01`));
  assert.ok(concise.includes(`${SITE_ORIGIN}/learn`));

  const full = buildLlmsFullTxt(catalogue);
  assert.ok(full.includes(`${SITE_ORIGIN}/lesson/L01`));
  assert.ok(full.includes(`${SITE_ORIGIN}/lesson/L35`));
  assert.ok(full.includes('Angles'));
  assert.ok(!full.includes('migrated reference lesson'));
});
