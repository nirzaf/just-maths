import { curriculumManifest } from '@/lib/curriculum/manifest';
import type { LearningCatalogue } from '@/lib/iprimary/catalogue';
import { publicLibraryUrls } from '@/lib/iprimary/discovery';
import { CONTENT_LAST_MODIFIED, SITE_ORIGIN, absoluteUrl } from './metadata';

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function allPublicIndexableUrls(catalogue: LearningCatalogue): string[] {
  const mathsUrls = [
    absoluteUrl('/'),
    ...curriculumManifest.units.map((unit) => absoluteUrl(`/unit/${unit.id}`)),
    ...curriculumManifest.lessons.map((lesson) =>
      absoluteUrl(`/lesson/${lesson.id}`),
    ),
  ];

  const learningLibraryUrls = publicLibraryUrls(catalogue).map((url) =>
    url.startsWith('http') ? url : `${SITE_ORIGIN}${url}`,
  );

  return [...new Set([...mathsUrls, ...learningLibraryUrls])];
}

export function buildSiteSitemap(catalogue: LearningCatalogue): string {
  const urls = allPublicIndexableUrls(catalogue);
  const items = urls
    .map(
      (url) =>
        `<url><loc>${escapeXml(url)}</loc><lastmod>${CONTENT_LAST_MODIFIED}</lastmod></url>`,
    )
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${items}</urlset>`;
}
