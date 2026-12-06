import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { PracticeLab } from '@/components/PracticeLab';
import { isLessonId } from '@/lib/curriculum/manifest';
import { createCurriculumRegistry } from '@/lib/curriculum/registry';
import { ensureUnitGenerators } from '@/lib/practice/registry';
import { createPracticeSession } from '@/lib/practice/session';
import { parsePracticeSearch } from '@/lib/routes';

const registry = createCurriculumRegistry();

export const Route = createFileRoute('/practice/$lessonId')({
  validateSearch: (search: Record<string, unknown>) => ({
    ...(typeof search.mode === 'string' ? { mode: search.mode } : {}),
  }),
  beforeLoad: ({ params }) => {
    if (!isLessonId(params.lessonId)) {
      throw notFound();
    }
  },
  loader: async ({ params }) => {
    if (!isLessonId(params.lessonId)) {
      throw notFound();
    }
    const summary = registry.getLessonSummary(params.lessonId);
    try {
      const lesson = await registry.getLesson(params.lessonId);
      await ensureUnitGenerators(lesson.unitId);
      const initialSession = createPracticeSession(lesson, 101, 'guided');
      return { lesson, summary, initialSession };
    } catch {
      return { lesson: null, summary, initialSession: undefined };
    }
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData?.summary
          ? `Practice ${loaderData.summary.id}: ${loaderData.summary.title} | Studytomy`
          : 'Practice Lab | Studytomy',
      },
    ],
  }),
  component: PracticeIdRoutePage,
});

function PracticeIdRoutePage() {
  const { lesson, summary, initialSession } = Route.useLoaderData();
  const search = Route.useSearch();
  const { mode } = parsePracticeSearch(search);

  if (!lesson) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 space-y-3">
        <h1 className="text-xl font-bold text-slate-950 font-display">
          Practice Lab: {summary?.id ?? ''} {summary?.title ?? ''}
        </h1>
        <p className="text-sm text-amber-900">
          This unit’s lesson module is not yet populated.
        </p>
        <Link
          to="/"
          className="inline-flex items-center px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold"
        >
          Back to Curriculum
        </Link>
      </div>
    );
  }

  return (
    <PracticeLab
      lesson={lesson}
      mode={mode}
      initialSession={mode === 'guided' ? initialSession : undefined}
    />
  );
}
