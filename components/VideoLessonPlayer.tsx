import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Link } from '@tanstack/react-router';
import type { LessonCatalogEntry } from '@/lib/lesson-library';

const SECONDS_PER_SLIDE = 36;

function formatTime(seconds: number) {
  const roundedSeconds = Math.floor(seconds);
  const minutes = Math.floor(roundedSeconds / 60)
    .toString()
    .padStart(2, '0');
  const remainder = (roundedSeconds % 60).toString().padStart(2, '0');
  return minutes + ':' + remainder;
}

export function VideoLessonPlayer({ lesson }: { lesson: LessonCatalogEntry }) {
  const slides = lesson.slides ?? [];
  const totalSeconds = slides.length * SECONDS_PER_SLIDE;
  const [progressSeconds, setProgressSeconds] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [revealedSlide, setRevealedSlide] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();
  const slideIndex = Math.min(
    Math.floor(progressSeconds / SECONDS_PER_SLIDE),
    Math.max(slides.length - 1, 0),
  );
  const slide = slides[slideIndex];
  const progressPercent = totalSeconds
    ? Math.min((progressSeconds / totalSeconds) * 100, 100)
    : 0;

  useEffect(() => {
    if (!isPlaying) return;

    const timer = window.setInterval(() => {
      setProgressSeconds((current) => Math.min(current + 0.25, totalSeconds));
    }, 250);

    return () => window.clearInterval(timer);
  }, [isPlaying, totalSeconds]);

  useEffect(() => {
    if (progressSeconds >= totalSeconds && totalSeconds > 0) {
      setIsPlaying(false);
    }
  }, [progressSeconds, totalSeconds]);

  if (!slide) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-slate-700">
          This lesson video is not available yet.
        </p>
        <Link
          to="/"
          className="mt-4 inline-block font-semibold text-sky-800 underline"
        >
          Return to all lessons
        </Link>
      </main>
    );
  }

  const goToSlide = (index: number) => {
    setProgressSeconds(index * SECONDS_PER_SLIDE);
    setRevealedSlide(null);
  };

  const togglePlayback = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (progressSeconds >= totalSeconds) setProgressSeconds(0);
    setIsPlaying(true);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg pr-2 font-display text-base font-bold text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
          >
            <ArrowLeft aria-hidden="true" className="size-4 text-sky-700" />
            <span>All Grade 5 lessons</span>
          </Link>
          <span className="hidden text-sm font-medium text-slate-500 sm:inline">
            Studytomy Portal
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
          <Link
            to="/"
            className="underline-offset-4 hover:text-sky-800 hover:underline"
          >
            Grade 5 lessons
          </Link>
          <span aria-hidden="true" className="px-2">
            /
          </span>
          <span className="font-medium text-slate-700">{lesson.strand}</span>
        </nav>

        <div className="mt-3 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-600">
              <span>Grade 5</span>
              <span aria-hidden="true">·</span>
              <span>Pearson Edexcel iPrimary</span>
              <span aria-hidden="true">·</span>
              <span>{lesson.strand}</span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              {lesson.title}
            </h1>
            <p className="mt-2 text-base leading-6 text-slate-600">
              {lesson.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="#lesson-video"
              className="inline-flex min-h-10 items-center rounded-full bg-sky-100 px-4 text-sm font-semibold text-sky-900 hover:bg-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
            >
              Lesson video
            </a>
            <a
              href="#practice-lab"
              className="inline-flex min-h-10 items-center rounded-full bg-white px-4 text-sm font-semibold text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
            >
              Practice lab
            </a>
          </div>
        </div>

        <div className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
          <section
            id="lesson-video"
            aria-labelledby="video-heading"
            className="scroll-mt-5"
          >
            <h2 id="video-heading" className="sr-only">
              Animated video lesson
            </h2>
            <div
              className="overflow-hidden rounded-2xl bg-slate-950 shadow-xl shadow-slate-900/10"
              onFocusCapture={() => setIsPlaying(false)}
            >
              <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs font-semibold text-slate-300 sm:px-6">
                <span className="inline-flex items-center gap-2">
                  <span
                    className="size-2 rounded-full bg-sky-400"
                    aria-hidden="true"
                  />
                  ANIMATED LESSON
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 aria-hidden="true" className="size-3.5" />
                  {lesson.duration}
                </span>
              </div>

              <div className="relative aspect-video min-h-[280px] overflow-hidden bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 px-5 py-6 text-white sm:min-h-[380px] sm:px-10 sm:py-8">
                <div
                  aria-hidden="true"
                  className="absolute -right-20 -top-24 size-72 rounded-full border-[44px] border-sky-300/10"
                />
                <div
                  aria-hidden="true"
                  className="absolute -bottom-28 left-1/3 size-64 rounded-full border-[36px] border-cyan-200/10"
                />
                <div className="relative flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between gap-4">
                    <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-sky-100 ring-1 ring-white/15">
                      {slide.eyebrow}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-slate-300">
                      {slideIndex + 1} / {slides.length}
                    </span>
                  </div>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={slideIndex}
                      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                      transition={{
                        duration: reduceMotion ? 0 : 0.24,
                        ease: 'easeOut',
                      }}
                      className="my-7 max-w-3xl"
                    >
                      <h3 className="max-w-2xl font-display text-2xl font-bold leading-tight tracking-tight sm:text-4xl">
                        {slide.title}
                      </h3>
                      <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base sm:leading-7">
                        {slide.explanation}
                      </p>
                      <div className="mt-6 inline-flex max-w-full whitespace-pre-line rounded-xl border border-white/10 bg-white/10 px-4 py-3 font-mono text-xl font-semibold leading-relaxed text-cyan-100 shadow-inner sm:px-6 sm:py-4 sm:text-3xl">
                        {slide.spotlight}
                      </div>
                      {slide.prompt && (
                        <div className="mt-5 max-w-xl rounded-xl border border-sky-300/20 bg-sky-950/70 p-4">
                          <p className="text-sm font-semibold text-white">
                            Quick check
                          </p>
                          <p className="mt-1 text-sm leading-6 text-slate-200">
                            {slide.prompt}
                          </p>
                          {revealedSlide === slideIndex ? (
                            <p className="mt-3 flex items-start gap-2 text-sm font-semibold text-emerald-200">
                              <Check
                                aria-hidden="true"
                                className="mt-0.5 size-4 shrink-0"
                              />
                              {slide.answer}
                            </p>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setRevealedSlide(slideIndex)}
                              className="mt-3 min-h-10 rounded-lg bg-white px-3 text-sm font-bold text-slate-900 transition-colors hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-sky-950"
                            >
                              Reveal answer
                            </button>
                          )}
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{lesson.title}</span>
                    <span className="font-mono tabular-nums">
                      {formatTime(progressSeconds)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-4 pb-4 pt-3 sm:px-6 sm:pb-5">
                <input
                  type="range"
                  min={0}
                  max={totalSeconds}
                  step={1}
                  value={progressSeconds}
                  onChange={(event) => {
                    setIsPlaying(false);
                    setProgressSeconds(Number(event.target.value));
                    setRevealedSlide(null);
                  }}
                  aria-label="Lesson video progress"
                  aria-valuetext={
                    'Chapter ' +
                    (slideIndex + 1) +
                    ' of ' +
                    slides.length +
                    ', ' +
                    formatTime(progressSeconds)
                  }
                  className="h-2 w-full cursor-pointer accent-sky-400"
                />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => goToSlide(Math.max(0, slideIndex - 1))}
                      disabled={slideIndex === 0}
                      aria-label="Previous chapter"
                      className="grid size-11 place-items-center rounded-xl text-slate-200 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                    >
                      <ArrowLeft aria-hidden="true" className="size-5" />
                    </button>
                    <button
                      type="button"
                      onClick={togglePlayback}
                      aria-label={
                        isPlaying ? 'Pause lesson video' : 'Play lesson video'
                      }
                      aria-pressed={isPlaying}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 text-sm font-bold text-white transition-colors hover:bg-sky-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                    >
                      {isPlaying ? (
                        <Pause aria-hidden="true" className="size-4" />
                      ) : (
                        <Play aria-hidden="true" className="size-4" />
                      )}
                      {isPlaying
                        ? 'Pause'
                        : progressSeconds >= totalSeconds
                          ? 'Replay'
                          : 'Play lesson'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        goToSlide(Math.min(slides.length - 1, slideIndex + 1))
                      }
                      disabled={slideIndex === slides.length - 1}
                      aria-label="Next chapter"
                      className="grid size-11 place-items-center rounded-xl text-slate-200 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                    >
                      <ArrowRight aria-hidden="true" className="size-5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-xs tabular-nums text-slate-400">
                    <span>{formatTime(progressSeconds)}</span>
                    <span aria-hidden="true">/</span>
                    <span>{formatTime(totalSeconds)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setProgressSeconds(0);
                        setIsPlaying(false);
                        setRevealedSlide(null);
                      }}
                      aria-label="Restart lesson video"
                      className="grid size-10 place-items-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                    >
                      <RotateCcw aria-hidden="true" className="size-4" />
                    </button>
                  </div>
                </div>
                <div
                  role="progressbar"
                  aria-label="Lesson video progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progressPercent)}
                  className="sr-only"
                >
                  {Math.round(progressPercent)}% complete
                </div>
              </div>
            </div>
          </section>

          <aside
            aria-labelledby="chapters-heading"
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-sky-700">
                  Lesson guide
                </p>
                <h2
                  id="chapters-heading"
                  className="mt-1 font-display text-lg font-bold text-slate-950"
                >
                  Chapters
                </h2>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                {slides.length} steps
              </span>
            </div>
            <ol className="mt-4 space-y-2">
              {slides.map((item, index) => {
                const selected = index === slideIndex;
                return (
                  <li key={item.eyebrow}>
                    <button
                      type="button"
                      onClick={() => goToSlide(index)}
                      aria-current={selected ? 'step' : undefined}
                      className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 ${
                        selected
                          ? 'bg-sky-50 text-sky-950 ring-1 ring-sky-200'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`grid size-7 shrink-0 place-items-center rounded-full font-mono text-xs font-semibold ${selected ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600'}`}
                      >
                        {index + 1}
                      </span>
                      <span className="text-sm font-semibold leading-5">
                        {item.eyebrow}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className="mt-5 rounded-xl bg-slate-50 p-3.5 text-sm leading-5 text-slate-600">
              <p className="font-semibold text-slate-900">Take your time</p>
              <p className="mt-1">
                Pause, replay a chapter or reveal each quick-check answer before
                moving on.
              </p>
            </div>
          </aside>
        </div>

        {lesson.curriculumRefs && (
          <p className="mt-5 text-xs leading-5 text-slate-500">
            Pearson iPrimary curriculum references:{' '}
            {lesson.curriculumRefs.join(', ')}
          </p>
        )}
      </main>
    </div>
  );
}
