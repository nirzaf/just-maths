import { createFileRoute, Link } from '@tanstack/react-router';
import { LessonStudio } from '@/components/LessonStudio';
import { TopicPracticeLab } from '@/components/TopicPracticeLab';
import { VideoLessonPlayer } from '@/components/VideoLessonPlayer';
import { LESSON_CATALOG } from '@/lib/lesson-library';
import { SCENES } from '@/lib/lesson-timeline';

export const Route = createFileRoute('/lessons/$slug')({
  validateSearch: (search) => ({
    ...(typeof search.scene === 'string' ? { scene: search.scene } : {}),
    ...(typeof search.view === 'string' ? { view: search.view } : {}),
    ...(typeof search.autostart === 'string'
      ? { autostart: search.autostart }
      : {}),
  }),
  head: ({ params }) => {
    const lesson = LESSON_CATALOG.find((entry) => entry.slug === params.slug);
    const title = lesson
      ? lesson.title + ' | Grade 5 Edexcel Maths | Studytomy Portal'
      : 'Lesson not found | Studytomy Portal';
    return { meta: [{ title }] };
  },
  component: LessonRoutePage,
});

function LessonRoutePage() {
  const { slug } = Route.useParams();
  const params = Route.useSearch();
  const lesson = LESSON_CATALOG.find((entry) => entry.slug === slug);

  if (!lesson) return <MissingLesson />;

  if (lesson.kind === 'interactive') {
    const sceneNum = Number(params.scene);
    const initialTime =
      sceneNum >= 1 && sceneNum <= SCENES.length
        ? SCENES[sceneNum - 1].startSec + 0.5
        : 0;
    const initialView = params.view === 'lab' ? 'lab' : 'video';
    const initialAutoStart = params.autostart === '1';

    return (
      <LessonStudio
        initialTime={initialTime}
        initialView={initialView}
        initialAutoStart={initialAutoStart}
      />
    );
  }

  return (
    <>
      <VideoLessonPlayer lesson={lesson} />
      <TopicPracticeLab lesson={lesson} />
    </>
  );
}

function MissingLesson() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-16 text-slate-900">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-sky-700">
          404 · Lesson not found
        </p>
        <h1 className="mt-3 font-display text-2xl font-bold">
          Let’s find another topic.
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          This lesson may have moved. Browse the Grade 5 lesson library to
          choose another one.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-700 focus-visible:ring-offset-2"
        >
          Browse all lessons
        </Link>
      </div>
    </main>
  );
}
