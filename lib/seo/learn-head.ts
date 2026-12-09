import type { LearningNavigation } from '@/lib/iprimary/navigation';
import {
  breadcrumbJsonLd,
  itemListJsonLd,
  learningResourceJsonLd,
} from './jsonld';
import { seo, type JsonLdObject } from './metadata';

function toLearnPath(relativePath: string): string {
  const cleaned = relativePath.replace(/^\/+/, '');
  return cleaned ? `/learn/${cleaned}` : '/learn';
}

function summarizeDescription(text: string): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= 155) return normalized;
  const truncated = normalized.slice(0, 152);
  const lastSpace = truncated.lastIndexOf(' ');
  return `${lastSpace > 80 ? truncated.slice(0, lastSpace) : truncated}...`;
}

export function learningRouteHead(
  view: (LearningNavigation & { indexable?: boolean }) | undefined,
  splatPath: string,
) {
  const path = toLearnPath(splatPath);
  if (!view) {
    return seo({
      title: 'Learning Library | Studytomy',
      description:
        'Explore Year 4 and Year 5 primary Science and Maths lessons with interactive models and practice.',
      path,
      noindex: true,
    });
  }

  const isLibraryRoot = !splatPath;
  const title = isLibraryRoot
    ? 'Learning Library – Year 4 & Year 5 Science and Maths | Studytomy'
    : `${view.title} | Studytomy`;
  const description = summarizeDescription(
    view.introduction ||
      `${view.title} primary lesson with clear explanations and interactive practice on Studytomy.`,
  );

  const lastCrumb = view.breadcrumbs.at(-1);
  const hasCurrentCrumb =
    lastCrumb !== undefined && toLearnPath(lastCrumb.path) === path;
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    ...view.breadcrumbs.map((crumb) => ({
      name: crumb.label,
      path: toLearnPath(crumb.path),
    })),
    ...(hasCurrentCrumb ? [] : [{ name: view.title, path }]),
  ];

  const jsonLd: JsonLdObject[] = [breadcrumbJsonLd(breadcrumbs)];

  if (view.objectives && view.objectives.length > 0) {
    const parentCrumb = view.breadcrumbs
      .filter((crumb) => toLearnPath(crumb.path) !== path)
      .at(-1);
    const levelLabel = view.metadata?.gradeLevel
      ? view.metadata.board === 'cambridge-primary'
        ? `Cambridge Primary Stage ${view.metadata.gradeLevel} (Grade ${view.metadata.gradeLevel})`
        : `Year ${view.metadata.gradeLevel} (Grade ${view.metadata.gradeLevel})`
      : 'Year 4 and Year 5 Primary';
    jsonLd.push(
      learningResourceJsonLd({
        title: view.title,
        description,
        path,
        educationalLevel: levelLabel,
        teaches: view.objectives,
        learningResourceType: 'Lesson',
        ...(parentCrumb
          ? {
              partOfName: parentCrumb.label,
              partOfPath: toLearnPath(parentCrumb.path),
            }
          : {}),
      }),
    );
  } else if (view.cards.length > 0) {
    jsonLd.push(
      itemListJsonLd({
        idSuffix: 'catalogue',
        name: view.title,
        description,
        path,
        items: view.cards.map((card) => ({
          name: card.label,
          path: toLearnPath(card.path),
          ...(card.note ? { description: card.note } : {}),
        })),
      }),
    );
  }

  return seo({
    title,
    description,
    path,
    noindex: view.indexable === false,
    jsonLd,
  });
}
