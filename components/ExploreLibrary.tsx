'use client';

import React, { useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Compass,
  FlaskConical,
  Search,
} from 'lucide-react';
import { curriculumManifest } from '@/lib/curriculum/manifest';
import type { StrandId } from '@/lib/curriculum/types';
import { useProgress } from '@/hooks/use-progress';

const ASSESSMENT_LINKS = [
  { routeKey: 'diagnostic', label: 'Diagnostic Check', badge: 'Start Here' },
  { routeKey: 'term-1', label: 'Term 1 Assessment', badge: 'U01–U06' },
  { routeKey: 'term-2', label: 'Term 2 Assessment', badge: 'U07–U11' },
  { routeKey: 'term-3', label: 'Term 3 Assessment', badge: 'U12–U16' },
  { routeKey: 'year', label: 'End-of-Year Paper', badge: 'Full Year' },
] as const;

export function ExploreLibrary() {
  const { hydrated, state: progressState } = useProgress();
  const [selectedStrand, setSelectedStrand] = useState<'all' | StrandId>('all');
  const [query, setQuery] = useState('');

  const lessonById = useMemo(
    () => new Map(curriculumManifest.lessons.map((l) => [l.id, l])),
    [],
  );

  const strandById = useMemo(
    () => new Map(curriculumManifest.strands.map((s) => [s.id, s])),
    [],
  );

  const filteredUnits = useMemo(() => {
    const q = query.trim().toLowerCase();
    return curriculumManifest.units.filter((unit) => {
      if (selectedStrand !== 'all' && unit.strandId !== selectedStrand) {
        return false;
      }
      if (!q) return true;
      const lessons = unit.lessonIds
        .map((id) => lessonById.get(id))
        .filter((l): l is NonNullable<typeof l> => Boolean(l));
      const haystack = [
        unit.id,
        unit.title,
        strandById.get(unit.strandId)?.title ?? '',
        ...lessons.flatMap((l) => [l.id, l.title, l.shortDescription]),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [query, selectedStrand, lessonById, strandById]);

  const totalObjectives = useMemo(
    () =>
      curriculumManifest.lessons.reduce(
        (sum, l) => sum + l.objectiveIds.length,
        0,
      ),
    [],
  );

  const masteredCount = useMemo(() => {
    if (!hydrated) return 0;
    return Object.values(progressState.objectives).filter(
      (obj) => obj?.status === 'mastered',
    ).length;
  }, [hydrated, progressState.objectives]);

  const resume = hydrated
    ? Object.values(progressState.lessons)
        .filter((lesson) => lesson.lastBaseTimeMs > 0)
        .sort((left, right) =>
          right.lastVisitedAt.localeCompare(left.lastVisitedAt),
        )[0]
    : undefined;
  const resumeLesson = resume ? lessonById.get(resume.lessonId) : undefined;

  return (
    <div className="study-essential-controls space-y-6">
      <section className="rounded-2xl border border-slate-200 border-l-4 border-l-brand-orange bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-900 text-xs font-semibold">
              <Compass className="w-3.5 h-3.5" />
              Year 5 Maths · {curriculumManifest.units.length} Units ·{' '}
              {curriculumManifest.lessons.length} Lessons
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-950 font-display tracking-tight">
              Year 5 Maths Learning Studio
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Explore all 16 Year 5 (Grade 5) units across 8 core Maths strands.
              Choose a unit, watch a step-by-step lesson, or practise with
              interactive models.
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-2">
            {hydrated ? (
              <Link
                to="/progress"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
              >
                <BarChart3 className="w-4 h-4 text-sky-400" />
                {masteredCount} / {totalObjectives} Objectives Mastered
              </Link>
            ) : (
              <Link
                to="/progress"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
              >
                <BarChart3 className="w-4 h-4 text-sky-400" />
                View Mastery Progress
              </Link>
            )}
          </div>
        </div>

        {resumeLesson && (
          <Link
            to="/lesson/$lessonId"
            params={{ lessonId: resumeLesson.id }}
            className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand-prussian px-4 py-2 text-sm font-semibold text-white"
          >
            Continue: {resumeLesson.title}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        )}
        <details className="border-t border-slate-200 pt-2">
          <summary className="min-h-12 cursor-pointer py-3 font-semibold text-slate-950">
            Assessments and checks
          </summary>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {ASSESSMENT_LINKS.map((item) => (
              <Link
                key={item.routeKey}
                to="/assessment/$unitId"
                params={{ unitId: item.routeKey }}
                className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-200 p-3 transition-colors group"
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-600">
                  <span>{item.badge}</span>
                  <ClipboardCheck className="w-3.5 h-3.5 text-sky-600" />
                </div>
                <div className="mt-1 text-xs font-bold text-slate-900 group-hover:text-sky-900">
                  {item.label}
                </div>
              </Link>
            ))}
          </div>
        </details>
      </section>

      <section aria-label="Filter curriculum units" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Strands"
          >
            <button
              type="button"
              onClick={() => setSelectedStrand('all')}
              aria-pressed={selectedStrand === 'all'}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                selectedStrand === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              All 8 Strands
            </button>
            {curriculumManifest.strands.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setSelectedStrand(st.id)}
                aria-pressed={selectedStrand === st.id}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                  selectedStrand === st.id
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {st.title}
              </button>
            ))}
          </div>

          <label className="relative block w-full sm:w-72">
            <span className="sr-only">Search units or lessons</span>
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              disabled={!hydrated}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search units, lessons, topics..."
              className="w-full rounded-xl border border-slate-400 bg-white pl-9 pr-3 py-2 text-base text-slate-900"
            />
          </label>
        </div>

        {filteredUnits.length === 0 && (
          <div
            className="rounded-2xl border border-slate-200 bg-white p-5"
            role="status"
          >
            <p className="font-semibold">No matching units or lessons.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedStrand('all');
              }}
              className="mt-2 rounded-xl bg-brand-prussian px-4 font-semibold text-white"
            >
              Clear search and filters
            </button>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredUnits.map((unit) => {
            const strand = strandById.get(unit.strandId);
            const unitLessons = unit.lessonIds
              .map((lid) => lessonById.get(lid))
              .filter((l): l is NonNullable<typeof l> => Boolean(l));
            const unitObjectives = unitLessons.flatMap(
              (lesson) => lesson.objectiveIds,
            );
            const mastered = hydrated
              ? unitObjectives.filter(
                  (id) => progressState.objectives[id]?.status === 'mastered',
                ).length
              : 0;

            return (
              <article
                key={unit.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
                      {strand?.title}
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-600">
                      {unit.id}
                    </span>
                  </div>

                  <div>
                    <Link
                      to="/unit/$unitId"
                      params={{ unitId: unit.id }}
                      className="inline-flex min-h-12 items-center text-xl font-bold text-slate-950 font-display hover:text-sky-700 transition-colors"
                    >
                      {unit.title}
                    </Link>
                    <p className="mt-0.5 text-sm text-slate-600">
                      {hydrated
                        ? `${unitLessons.length} lessons · ${mastered} of ${unitObjectives.length} objectives mastered`
                        : `${unitLessons.length} lessons · ${unitObjectives.length} objectives`}
                    </p>
                    {hydrated && (
                      <progress
                        className="study-progress mt-2 w-full"
                        aria-label={`${unit.title} mastery`}
                        value={mastered}
                        max={unitObjectives.length}
                      />
                    )}
                  </div>

                  <ul className="space-y-1.5 border-t border-slate-100 pt-3">
                    {unitLessons.map((lesson) => {
                      const masteredInLesson = hydrated
                        ? lesson.objectiveIds.filter(
                            (oid) =>
                              progressState.objectives[oid]?.status ===
                              'mastered',
                          ).length
                        : 0;
                      return (
                        <li
                          key={lesson.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <Link
                            to="/lesson/$lessonId"
                            params={{ lessonId: lesson.id }}
                            className="text-slate-800 hover:text-sky-700 font-medium flex min-h-12 min-w-0 items-center gap-2"
                          >
                            <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="font-mono text-slate-600">
                              {lesson.id}
                            </span>
                            <span className="min-w-0">{lesson.title}</span>
                          </Link>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {hydrated && masteredInLesson > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 font-mono text-[10px]">
                                {masteredInLesson}/{lesson.objectiveIds.length}
                              </span>
                            )}
                            <Link
                              to="/practice/$lessonId"
                              params={{ lessonId: lesson.id }}
                              className="inline-flex min-h-12 items-center gap-1.5 rounded-xl bg-sky-50 px-3 text-brand-accent font-semibold"
                              aria-label={`Practice ${lesson.title}`}
                            >
                              <FlaskConical className="w-3 h-3" />
                              Practice
                            </Link>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <Link
                    to="/assessment/$unitId"
                    params={{ unitId: unit.id }}
                    aria-label={`Take Unit Check assessment for ${unit.title}`}
                    className="text-slate-600 hover:text-slate-950 font-medium inline-flex min-h-12 items-center gap-1"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    Unit Check
                  </Link>
                  <Link
                    to="/unit/$unitId"
                    params={{ unitId: unit.id }}
                    aria-label={`Open Unit ${unit.id}: ${unit.title}`}
                    className="inline-flex min-h-12 items-center gap-1 font-semibold text-sky-700 hover:underline"
                  >
                    Open Unit
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
