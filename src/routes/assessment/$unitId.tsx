import { noIndex } from '@/lib/iprimary/discovery';
import { createFileRoute, notFound } from '@tanstack/react-router';
import { AssessmentPlayer } from '@/components/AssessmentPlayer';
import { createAssessmentSession, getAssessmentSpec } from '@/lib/assessment';
import { ensureUnitGenerators } from '@/lib/practice/registry';

export const Route = createFileRoute('/assessment/$unitId')({
  loader: async ({ params }) => {
    const spec = getAssessmentSpec(params.unitId);
    if (!spec) {
      throw notFound();
    }
    await Promise.all(spec.unitIds.map(ensureUnitGenerators));
    const initialSession = createAssessmentSession(spec, 20261206);
    return { spec, initialSession };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? `${loaderData.spec.title} | Studytomy`
          : 'Assessment | Studytomy',
      },
      noIndex,
    ],
  }),
  component: AssessmentRoutePage,
});

function AssessmentRoutePage() {
  const { spec, initialSession } = Route.useLoaderData();
  return <AssessmentPlayer spec={spec} initialSession={initialSession} />;
}
