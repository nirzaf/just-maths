import { createFileRoute, notFound } from '@tanstack/react-router';
import {
  LearningNavigationPage,
  LearningNavError,
  LearningNavLoading,
  LearningNavMissing,
} from '@/components/learning/navigation';
import { learningRouteHead } from '@/lib/seo/learn-head';
import { loadLearningNavigation } from '@/src/server/learning-navigation.functions';
import { validateLearnSearch } from './learn.index';

export const Route = createFileRoute('/learn/$')({
  validateSearch: validateLearnSearch,
  loaderDeps: ({ search }) => ({
    board: search.board,
    grade: search.grade,
  }),
  loader: async ({ params, deps }) => {
    const view = await loadLearningNavigation({
      data: {
        path: params._splat ?? '',
        board: deps.board,
        grade: deps.grade,
      },
    });
    if (!view) throw notFound();
    return view;
  },
  head: ({ loaderData, params }) =>
    learningRouteHead(loaderData, params._splat ?? ''),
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
