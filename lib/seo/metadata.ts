export const SITE_ORIGIN = 'https://practice.studytomy.com';
export const SITE_NAME = 'Studytomy';
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/studytomy-logo.png`;
export const DEFAULT_LOCALE = 'en_GB';
export const CONTENT_LAST_MODIFIED = '2026-12-09';

export type JsonLdObject = Record<string, unknown>;

export interface SeoInput {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: 'website' | 'article';
  noindex?: boolean;
  nofollow?: boolean;
  jsonLd?: JsonLdObject | readonly JsonLdObject[];
}

export function normalizeCanonicalPath(path: string): string {
  const withoutHash = path.split('#')[0] ?? '/';
  const withoutQuery = withoutHash.split('?')[0] ?? '/';
  const withLeadingSlash = withoutQuery.startsWith('/')
    ? withoutQuery
    : `/${withoutQuery}`;
  const collapsed = withLeadingSlash.replace(/\/{2,}/g, '/');
  if (collapsed.length > 1 && collapsed.endsWith('/')) {
    return collapsed.slice(0, -1);
  }
  return collapsed || '/';
}

export function absoluteUrl(path: string): string {
  const normalized = normalizeCanonicalPath(path);
  return normalized === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${normalized}`;
}

export function seo({
  title,
  description,
  path,
  image = DEFAULT_OG_IMAGE,
  type = 'website',
  noindex = false,
  nofollow = false,
  jsonLd,
}: SeoInput) {
  const canonical = absoluteUrl(path);
  const robots = noindex
    ? nofollow
      ? 'noindex, nofollow'
      : 'noindex, follow'
    : 'index, follow';

  const jsonLdEntries = jsonLd
    ? Array.isArray(jsonLd)
      ? jsonLd
      : [jsonLd]
    : [];

  return {
    meta: [
      { title },
      { name: 'description', content: description },
      { name: 'robots', content: robots },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:url', content: canonical },
      { property: 'og:type', content: type },
      { property: 'og:image', content: image },
      { property: 'og:locale', content: DEFAULT_LOCALE },
      { property: 'og:site_name', content: SITE_NAME },
      { name: 'twitter:card', content: 'summary' },
      { name: 'twitter:title', content: title },
      { name: 'twitter:description', content: description },
      { name: 'twitter:image', content: image },
    ],
    links: [{ rel: 'canonical', href: canonical }],
    ...(jsonLdEntries.length > 0
      ? {
          scripts: jsonLdEntries.map((entry) => ({
            type: 'application/ld+json',
            children: JSON.stringify(entry),
          })),
        }
      : {}),
  };
}
