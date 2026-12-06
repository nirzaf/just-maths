import { createFileRoute, notFound } from '@tanstack/react-router';
import { UnitOverview } from '@/components/UnitOverview';
import { curriculumManifest } from '@/lib/curriculum/manifest';

export const Route = createFileRoute('/unit/$unitId')({
  loader: ({ params }) => {
    const unit = curriculumManifest.units.find((u) => u.id === params.unitId);
    if (!unit) {
      throw notFound();
    }
    return { unit };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? `${loaderData.unit.id}: ${loaderData.unit.title} | Studytomy`
          : 'Unit | Studytomy',
      },
    ],
  }),
  component: UnitRoutePage,
});

function UnitRoutePage() {
  const { unit } = Route.useLoaderData();
  return <UnitOverview unit={unit} />;
}
