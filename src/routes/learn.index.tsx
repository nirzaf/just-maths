import { createFileRoute, notFound } from '@tanstack/react-router';
import {
  LearningNavigationPage,
  LearningNavError,
  LearningNavLoading,
  LearningNavMissing,
} from '@/components/learning/navigation';
import { libraryHead } from '@/lib/iprimary/discovery';
import type { BoardFilter, GradeFilter } from '@/lib/iprimary/navigation';
import { loadLearningNavigation } from '@/src/server/learning-navigation.functions';

export interface LearnSearchParams {
  board?: BoardFilter;
  grade?: GradeFilter;
}

export function validateLearnSearch(
  search: Record<string, unknown>,
): LearnSearchParams {
  const board =
    search.board === 'edexcel-iprimary' ||
    search.board === 'cambridge-primary' ||
    search.board === 'combined'
      ? search.board
      : undefined;
  const rawGrade = search.grade;
  const grade =
    rawGrade === '4' || rawGrade === 4
      ? '4'
      : rawGrade === '5' || rawGrade === 5
        ? '5'
        : rawGrade === 'all'
          ? 'all'
          : undefined;
  return {
    ...(board ? { board } : {}),
    ...(grade ? { grade } : {}),
  };
}

export const Route = createFileRoute('/learn/')({
  validateSearch: validateLearnSearch,
  loaderDeps: ({ search }) => ({
    board: search.board,
    grade: search.grade,
  }),
  loader: async ({ deps }) => {
    const view = await loadLearningNavigation({
      data: { path: '', board: deps.board, grade: deps.grade },
    });
    if (!view) throw notFound();
    return view;
  },
  head: ({ loaderData }) => libraryHead(loaderData, loaderData?.indexable),
  pendingComponent: LearningNavLoading,
  notFoundComponent: LearningNavMissing,
  errorComponent: LearningNavError,
  component: LearningRoutePage,
});

function LearningRoutePage() {
  const search = Route.useSearch();
  return (
    <LearningNavigationPage view={Route.useLoaderData()} search={search} />
  );
}
