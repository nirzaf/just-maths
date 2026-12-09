import { createFileRoute, notFound } from '@tanstack/react-router';
import {
  LearningNavigationPage,
  LearningNavError,
  LearningNavLoading,
  LearningNavMissing,
} from '@/components/learning/navigation';
import { libraryHead } from '@/lib/iprimary/discovery';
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
