import { createFileRoute, notFound } from '@tanstack/react-router';
import {
  LearningNavigationPage,
  LearningNavError,
  LearningNavLoading,
  LearningNavMissing,
} from '@/components/learning/navigation';
import { loadLearningNavigation } from '@/src/server/learning-navigation.functions';

export const Route = createFileRoute('/learn/$')({
  loader: async ({ params }) => {
    const view = await loadLearningNavigation({ data: params._splat ?? '' });
    if (!view) throw notFound();
    return view;
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.title ?? 'Learning library'} | Studytomy` }],
  }),
  pendingComponent: LearningNavLoading,
  notFoundComponent: LearningNavMissing,
  errorComponent: LearningNavError,
  component: LearningRoutePage,
});

function LearningRoutePage() {
  return <LearningNavigationPage view={Route.useLoaderData()} />;
}
