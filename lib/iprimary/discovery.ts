import type { LearningCatalogue } from './catalogue';
import {
  buildLearningNavigation,
  type LearningNavigation,
} from './navigation';

export const PRACTICE_ORIGIN = 'https://practice.studytomy.com';
export const LIBRARY_DESCRIPTION =
  'Explore free Grade 4 and Grade 5 Maths and Science lessons aligned with Pearson Edexcel iPrimary and Cambridge Primary (0097), with interactive models and practice.';

export const noIndex = { name: 'robots', content: 'noindex, follow' };

export function canonicalLibraryUrl(path: string) {
  return PRACTICE_ORIGIN + (path ? '/learn/' + path : '/learn');
}

export function libraryHead(view?: LearningNavigation, indexable = true) {
  if (!view || !indexable || (!view.objectives?.length && !view.cards.length)) {
    return {
      meta: [
        {
          title: view
            ? view.title + ' | Studytomy'
            : 'Learning library | Studytomy',
        },
        noIndex,
      ],
      links: [],
    };
  }

  const path = view.breadcrumbs.at(-1)?.path ?? '';
  const context = view.breadcrumbs
    .slice(1, -1)
    .slice(0, 2)
    .map(({ label }) => label)
    .join(' ');
  const title =
    (context ? view.title + ' · ' + context : view.title) + ' | Studytomy';
  const description = !path
    ? LIBRARY_DESCRIPTION
    : view.objectives?.length
      ? context + ': ' + view.objectives.join(' ')
      : view.title +
        (context ? ' (' + context + ')' : '') +
        ': ' +
        view.introduction;
  const href = canonicalLibraryUrl(path);

  return {
    meta: [
      { title },
      { name: 'description', content: description },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:url', content: href },
    ],
    links: [{ rel: 'canonical', href }],
  };
}

const cataloguePaths = new WeakMap<LearningCatalogue, ReadonlySet<string>>();

function publicLibraryPaths(catalogue: LearningCatalogue): ReadonlySet<string> {
  const cached = cataloguePaths.get(catalogue);
  if (cached) return cached;
  const paths = [''];
  for (const year of catalogue.years) {
    const subjects = catalogue
      .subjectsForYear(year.id)
      .filter(
        (subject) =>
          subject.status === 'available' &&
          subject.units.some((unit) => unit.lessons.length),
      );
    if (!subjects.length) continue;
    paths.push(year.id);
    for (const subject of subjects) {
      const subjectPath = year.id + '/' + subject.id;
      paths.push(subjectPath);
      for (const unit of subject.units) {
        if (!unit.lessons.length) continue;
        const unitPath = subjectPath + '/' + unit.id;
        paths.push(unitPath);
        for (const lesson of unit.lessons)
          paths.push(unitPath + '/' + lesson.id);
      }
    }
  }
  const distinct = new Set(paths);
  cataloguePaths.set(catalogue, distinct);
  return distinct;
}

export function isPublicLibraryPath(
  catalogue: LearningCatalogue,
  path: string,
) {
  if (publicLibraryPaths(catalogue).has(path)) return true;
  if (/^(edexcel-iprimary|cambridge-primary)\//.test(path)) {
    const nav = buildLearningNavigation(catalogue, path);
    return Boolean(nav && (nav.objectives?.length || nav.cards.length));
  }
  return false;
}

export function publicLibraryUrls(catalogue: LearningCatalogue): string[] {
  return Array.from(publicLibraryPaths(catalogue), canonicalLibraryUrl);
}

export function librarySitemap(catalogue: LearningCatalogue) {
  // Paths are composed only from validated lowercase content IDs, with a fixed HTTPS origin.
  const entries = publicLibraryUrls(catalogue)
    .map((url) => '  <url><loc>' + url + '</loc></url>')
    .join('\n');
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    entries +
    '\n</urlset>\n'
  );
}
