import {
  createFileRoute,
  Link,
  notFound,
  redirect,
} from '@tanstack/react-router';
import { LessonStudio } from '@/components/LessonStudio';
import { isLessonId } from '@/lib/curriculum/manifest';
import { createCurriculumRegistry } from '@/lib/curriculum/registry';
import { getSceneByNumber } from '@/lib/player/timeline';
import { ensureUnitGenerators } from '@/lib/practice/registry';
import { parseLessonSearch } from '@/lib/routes';

const registry = createCurriculumRegistry();

export const Route = createFileRoute('/lesson/$lessonId')({
  validateSearch: (search: Record<string, unknown>) => {
    const hasScene =
      typeof search.scene === 'string' || typeof search.scene === 'number';
    const parsed = parseLessonSearch(search);
    return {
      ...(hasScene ? { scene: parsed.scene } : {}),
      ...(typeof search.view === 'string' ? { view: search.view } : {}),
      ...(parsed.autostart ? { autostart: 1 } : {}),
    };
  },
  beforeLoad: ({ params, search }) => {
    if (!isLessonId(params.lessonId)) {
      throw notFound();
    }
    const parsed = parseLessonSearch(search);
    if (parsed.view === 'practice') {
      throw redirect({
        to: '/practice/$lessonId',
        params: { lessonId: params.lessonId },
        replace: true,
      });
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
      return { lesson, summary };
    } catch {
      return { lesson: null, summary };
    }
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData?.summary
          ? `${loaderData.summary.id}: ${loaderData.summary.title} | Studytomy`
          : 'Lesson | Studytomy',
      },
    ],
  }),
  component: LessonIdRoutePage,
});

function LessonIdRoutePage() {
  const { lesson, summary } = Route.useLoaderData();
  const search = Route.useSearch();
  const parsed = parseLessonSearch(search);

  if (!lesson) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 space-y-3">
        <h1 className="text-xl font-bold text-slate-950 font-display">
          {summary ? `${summary.id}: ${summary.title}` : 'Lesson Not Loaded'}
        </h1>
        <p className="text-sm text-amber-900">
          This lesson definition is not yet published in its unit module.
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

  const initialScene = getSceneByNumber(lesson, parsed.scene);

  return (
    <LessonStudio
      lesson={lesson}
      initialBaseTimeMs={initialScene.startMs}
      autoStart={parsed.autostart}
    />
  );
}
