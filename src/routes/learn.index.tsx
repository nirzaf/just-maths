import { createFileRoute, notFound } from '@tanstack/react-router';
import {
  LearningNavigationPage,
  LearningNavError,
  LearningNavLoading,
  LearningNavMissing,
} from '@/components/learning/navigation';
import { libraryHead } from '@/lib/iprimary/discovery';
import { loadLearningNavigation } from '@/src/server/learning-navigation.functions';

export const Route = createFileRoute('/learn/')({
  loader: async () => {
    const view = await loadLearningNavigation({ data: '' });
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
  return <LearningNavigationPage view={Route.useLoaderData()} />;
}
