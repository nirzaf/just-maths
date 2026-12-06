import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clock3,
  Compass,
  GraduationCap,
  Play,
  Search,
  Shapes,
} from 'lucide-react';
import { Link } from '@tanstack/react-router';
import {
  LESSON_CATALOG,
  LESSON_STRANDS,
  type LessonCatalogEntry,
  type LessonStrand,
} from '@/lib/lesson-library';

const strandClasses: Record<LessonStrand, string> = {
  Number: 'bg-sky-50 text-sky-800 ring-sky-200',
  Algebra: 'bg-violet-50 text-violet-800 ring-violet-200',
  Geometry: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  Statistics: 'bg-amber-50 text-amber-900 ring-amber-200',
};

const cardClasses: Record<LessonCatalogEntry['color'], string> = {
  sky: 'from-sky-100 to-cyan-50 text-sky-800',
  violet: 'from-violet-100 to-fuchsia-50 text-violet-800',
  emerald: 'from-emerald-100 to-teal-50 text-emerald-800',
  amber: 'from-amber-100 to-yellow-50 text-amber-900',
  rose: 'from-rose-100 to-orange-50 text-rose-800',
  teal: 'from-teal-100 to-cyan-50 text-teal-800',
};

export function ExploreLibrary() {
  const [query, setQuery] = useState('');
  const [strand, setStrand] = useState<'All' | LessonStrand>('All');

  const lessons = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return LESSON_CATALOG.filter((lesson) => {
      const matchesStrand = strand === 'All' || lesson.strand === strand;
      const searchableText = [
        lesson.title,
        lesson.subtitle,
        lesson.strand,
        ...lesson.keywords,
      ]
        .join(' ')
        .toLocaleLowerCase();
      return (
        matchesStrand &&
        (!normalizedQuery || searchableText.includes(normalizedQuery))
      );
    });
  }, [query, strand]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-5 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            aria-label="Studytomy Portal home"
            className="inline-flex shrink-0 items-center gap-2 font-display text-lg font-bold tracking-tight text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-sky-600 text-white">
              <GraduationCap aria-hidden="true" className="size-5" />
            </span>
            <span>Studytomy Portal</span>
          </Link>
          <nav
            aria-label="Main navigation"
            className="flex items-center gap-5 text-sm font-medium"
          >
            <a
              href="#lessons"
              className="text-slate-700 transition-colors hover:text-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
            >
              Lessons
            </a>
            <a
              href="#curriculum"
              className="hidden text-slate-700 transition-colors hover:text-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 sm:inline"
            >
              Curriculum
            </a>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-7xl gap-8 px-4 pb-10 pt-10 sm:px-6 sm:pt-14 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:px-8 lg:pb-14">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white px-3 py-1.5 text-sm font-semibold text-sky-800 shadow-sm">
              <span
                className="size-2 rounded-full bg-sky-500"
                aria-hidden="true"
              />
              Grade 5 · Pearson Edexcel iPrimary
            </div>
            <h1 className="mt-5 max-w-xl font-display text-4xl font-bold leading-tight tracking-tight text-slate-950 sm:text-5xl">
              Maths that makes sense.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
              Explore short visual lessons, practise a new idea, and build your
              confidence one step at a time.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-slate-600">
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 ring-1 ring-slate-200">
                <BookOpen aria-hidden="true" className="size-4 text-sky-700" />
                {LESSON_CATALOG.length} lessons
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 ring-1 ring-slate-200">
                <Shapes aria-hidden="true" className="size-4 text-sky-700" />4
                maths strands
              </span>
            </div>
          </div>

          <Link
            to="/lessons/$slug"
            params={{ slug: 'angles' }}
            className="group relative isolate overflow-hidden rounded-3xl bg-slate-950 p-6 text-white shadow-xl shadow-slate-900/10 transition duration-200 hover:-translate-y-0.5 hover:shadow-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-500 focus-visible:ring-offset-4 sm:p-8"
          >
            <div
              aria-hidden="true"
              className="absolute -right-10 -top-12 -z-10 size-64 rounded-full border-[32px] border-sky-400/20"
            />
            <div
              aria-hidden="true"
              className="absolute -bottom-16 right-20 -z-10 size-44 rounded-full border-[24px] border-cyan-300/10"
            />
            <div className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-sky-100 ring-1 ring-white/15">
                <Compass aria-hidden="true" className="size-4" />
                Featured interactive lesson
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm text-slate-300">
                <Clock3 aria-hidden="true" className="size-4" /> 6:30
              </span>
            </div>
            <div className="mt-10 max-w-md">
              <p className="text-sm font-semibold text-sky-200">Geometry</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Exploring angles
              </h2>
              <p className="mt-3 max-w-sm leading-6 text-slate-300">
                Classify, measure and draw angles, then try the interactive
                protractor lab.
              </p>
            </div>
            <span className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-xl bg-sky-500 px-5 py-3 text-sm font-bold text-white transition-colors group-hover:bg-sky-400">
              Start learning{' '}
              <ArrowRight aria-hidden="true" className="size-4" />
            </span>
          </Link>
        </section>

        <section
          id="lessons"
          className="scroll-mt-24 border-t border-slate-200 bg-white"
        >
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-sm font-semibold text-sky-700">
                  Your lesson library
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                  What would you like to learn?
                </h2>
              </div>
              <p
                className="text-sm text-slate-500"
                aria-live="polite"
                aria-atomic="true"
              >
                {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}
                {strand !== 'All' ? ' in ' + strand : ''}
              </p>
            </div>

            <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(250px,0.7fr)_1.3fr] lg:items-end">
              <div>
                <label
                  htmlFor="lesson-search"
                  className="mb-2 block text-sm font-semibold text-slate-800"
                >
                  Search topics
                </label>
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    id="lesson-search"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Try ‘fractions’ or ‘time’"
                    className="min-h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-500 focus:border-sky-600 focus:ring-4 focus:ring-sky-100"
                  />
                </div>
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold text-slate-800">
                  Browse by strand
                </p>
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label="Filter lessons by strand"
                >
                  {LESSON_STRANDS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={strand === item}
                      onClick={() => setStrand(item)}
                      className={`min-h-10 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 ${
                        strand === item
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {lessons.length > 0 ? (
              <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {lessons.map((lesson) => (
                  <LessonCard key={lesson.slug} lesson={lesson} />
                ))}
              </div>
            ) : (
              <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
                <p className="font-semibold text-slate-900">No lessons found</p>
                <p className="mt-1 text-sm text-slate-600">
                  Try another topic or choose a different strand.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setStrand('All');
                  }}
                  className="mt-4 inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold text-sky-800 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>
        </section>

        <section
          id="curriculum"
          className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
        >
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="max-w-3xl">
              <p className="font-semibold text-slate-900">
                Aligned to Pearson Edexcel iPrimary Mathematics
              </p>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                The library follows the Number, Algebra, Geometry and Statistics
                strands. Pearson’s International Award draws objectives from
                Years 4–6, so lesson selections are organized here for Grade 5.
              </p>
            </div>
            <a
              href="https://qualifications.pearson.com/content/dam/pdf/International-Primary-Curriculum/Mathematics/2018/SpecificationandSampleAssessments/iprimary-awd-maths.pdf"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:border-sky-400 hover:text-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
            >
              View Pearson specification
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>Studytomy Portal · Grade 5 Mathematics</span>
          <span>Learn a little. Understand a lot.</span>
        </div>
      </footer>
    </div>
  );
}

function LessonCard({ lesson }: { lesson: LessonCatalogEntry }) {
  const cardStrand = strandClasses[lesson.strand];
  const visualClass = cardClasses[lesson.color];
  const slide = lesson.slides?.[2] ?? lesson.slides?.[0];

  return (
    <Link
      to="/lessons/$slug"
      params={{ slug: lesson.slug }}
      className="group flex min-h-[310px] flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-200 sm:p-5"
    >
      <div
        className={`relative flex h-28 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br ${visualClass}`}
      >
        <div
          aria-hidden="true"
          className="absolute -right-5 -top-9 size-24 rounded-full border-[14px] border-current opacity-[0.08]"
        />
        <span className="relative whitespace-pre-line px-4 text-center font-mono text-xl font-semibold tracking-tight sm:text-2xl">
          {lesson.kind === 'interactive'
            ? '∠  45°   90°   135°'
            : (slide?.spotlight ?? lesson.title)}
        </span>
        {lesson.kind === 'interactive' && (
          <span className="absolute bottom-2 right-2 grid size-8 place-items-center rounded-full bg-white/80 text-sky-800 shadow-sm">
            <Compass aria-hidden="true" className="size-4" />
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${cardStrand}`}
        >
          {lesson.strand}
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
          <Clock3 aria-hidden="true" className="size-3.5" />
          {lesson.duration}
        </span>
      </div>

      <h3 className="mt-3 font-display text-lg font-bold leading-snug text-slate-950 group-hover:text-sky-800">
        {lesson.title}
      </h3>
      <p className="mt-1 text-sm leading-5 text-slate-600">{lesson.subtitle}</p>

      <span className="mt-auto flex items-center justify-between pt-5 text-sm font-semibold text-slate-800">
        <span className="inline-flex items-center gap-2">
          {lesson.kind === 'interactive' ? (
            <Compass aria-hidden="true" className="size-4 text-sky-700" />
          ) : (
            <Play aria-hidden="true" className="size-4 text-sky-700" />
          )}
          {lesson.kind === 'interactive'
            ? 'Interactive lesson'
            : 'Video lesson'}
        </span>
        <ArrowUpRight
          aria-hidden="true"
          className="size-4 text-slate-500 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-sky-700"
        />
      </span>
    </Link>
  );
}
