'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Eye,
  HelpCircle,
  Lightbulb,
  PlayCircle,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import type {
  GradeResult,
  LearningMode,
  LessonDefinition,
  PracticeSession,
} from '@/lib/curriculum/types';
import { useProgress } from '@/hooks/use-progress';
import { ensureUnitGenerators } from '@/lib/practice/registry';
import {
  advancePracticeSession,
  createPracticeSession,
  requestPracticeHint,
  revealPracticeSolution,
  submitPracticeAnswer,
  setPracticeExplorationMode,
  updatePracticeDraft,
} from '@/lib/practice/session';
import { QuestionView } from '@/components/practice/QuestionView';
import { formatAnswerBrief } from '@/components/LessonStudio';
import { playProceduralSfx } from '@/lib/audio-engine';

export type PracticeMode = Exclude<LearningMode, 'assessment'>;

export interface PracticeLabProps {
  lesson: LessonDefinition;
  mode?: PracticeMode;
  initialSeed?: number;
  initialSession?: PracticeSession;
}

const MODE_LABELS: Readonly<Record<PracticeMode, string>> = {
  guided: 'Guided Practice',
  independent: 'Independent Practice',
  mastery: 'Mastery Challenge',
};

function tryCreateSession(
  lesson: LessonDefinition,
  seed: number,
  mode: PracticeMode,
): { session: PracticeSession | null; error: string | null } {
  try {
    return {
      session: createPracticeSession(lesson, seed, mode),
      error: null,
    };
  } catch (err) {
    return {
      session: null,
      error:
        err instanceof Error ? err.message : 'Practice generator unavailable.',
    };
  }
}

export function PracticeLab({
  lesson,
  mode: initialMode = 'guided',
  initialSeed = 101,
  initialSession,
}: PracticeLabProps) {
  const {
    hydrated,
    state: progressState,
    addAttempt,
    savePracticeSession,
  } = useProgress();

  const [mode, setMode] = useState<PracticeMode>(initialMode);
  const [seed, setSeed] = useState(initialSeed);
  const [sessionState, setSessionState] = useState<{
    session: PracticeSession | null;
    error: string | null;
  }>(() =>
    initialSession &&
    initialSession.lessonId === lesson.id &&
    initialSession.mode === initialMode
      ? { session: initialSession, error: null }
      : tryCreateSession(lesson, initialSeed, initialMode),
  );
  const [lastFeedback, setLastFeedback] = useState<GradeResult | null>(null);
  const [isExploring, setIsExploring] = useState(false);
  const [hydratedKey, setHydratedKey] = useState<string>('');
  const feedbackAudioContext = useRef<AudioContext | null>(null);

  const { session, error } = sessionState;
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const handleExplorationChange = useCallback(
    (exploring: boolean) => {
      setIsExploring(exploring);
      const current = sessionRef.current;
      const question = current?.questions[current.currentIndex];
      if (!current || !question) return;
      const next = setPracticeExplorationMode(current, question.id, exploring);
      if (next !== current) {
        setSessionState({ session: next, error: null });
        sessionRef.current = next;
        if (hydrated) savePracticeSession(next);
      }
    },
    [hydrated, savePracticeSession],
  );

  useEffect(
    () => () => {
      feedbackAudioContext.current?.close().catch(() => {});
    },
    [],
  );

  useEffect(() => {
    void ensureUnitGenerators(lesson.unitId).then(() => {
      setSessionState((prev) =>
        prev.session ? prev : tryCreateSession(lesson, seed, mode),
      );
    });
  }, [lesson, seed, mode]);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    const key = `${lesson.id}:${mode}`;
    if (!hydrated) {
      return;
    }
    if (hydratedKey === key) return;
    setHydratedKey(key);
    const existing = progressState.practiceSessions.find(
      (s) =>
        s.lessonId === lesson.id && s.mode === mode && s.state !== 'completed',
    );
    const cur = sessionRef.current;
    const curDirty =
      cur && (Object.keys(cur.drafts).length > 0 || cur.attemptIds.length > 0);
    if (curDirty && cur) {
      savePracticeSession(cur);
    } else if (existing) {
      setSessionState({ session: existing, error: null });
    } else if (
      initialSession &&
      initialSession.lessonId === lesson.id &&
      initialSession.mode === mode
    ) {
      const target = cur ?? initialSession;
      if (!cur) {
        setSessionState({ session: initialSession, error: null });
      }
      savePracticeSession(target);
    } else {
      void ensureUnitGenerators(lesson.unitId).then(() => {
        const created = tryCreateSession(lesson, seed, mode);
        setSessionState(created);
        if (created.session) {
          savePracticeSession(created.session);
        }
      });
    }
  }, [
    hydrated,
    hydratedKey,
    lesson,
    mode,
    seed,
    initialSession,
    progressState.practiceSessions,
    savePracticeSession,
  ]);

  const updateAndPersist = (next: PracticeSession) => {
    setSessionState({ session: next, error: null });
    if (hydrated) {
      savePracticeSession(next);
    }
  };

  const handleRestart = (nextMode: PracticeMode = mode) => {
    const nextSeed = seed + 1;
    setSeed(nextSeed);
    setMode(nextMode);
    setLastFeedback(null);
    setIsExploring(false);
    setHydratedKey(`${lesson.id}:${nextMode}`);
    const created = tryCreateSession(lesson, nextSeed, nextMode);
    setSessionState(created);
    if (created.session && hydrated) {
      savePracticeSession(created.session);
    }
  };

  if (error || !session) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 space-y-3">
        <h2 className="text-lg font-bold text-slate-900 font-display">
          Practice Lab: {lesson.id} — {lesson.title}
        </h2>
        <p className="text-sm text-amber-900">
          {error ?? 'Practice questions for this lesson are not available yet.'}
        </p>
        <a
          href={`/lesson/${lesson.id}`}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-sm font-semibold"
        >
          <PlayCircle className="w-4 h-4" />
          Back to Lesson Studio
        </a>
      </div>
    );
  }

  const currentQuestion = session.questions[session.currentIndex];
  const draft = currentQuestion
    ? (session.drafts[currentQuestion.id] ?? '')
    : '';
  const hintsRevealed = currentQuestion
    ? session.mode === 'guided'
      ? Math.max(1, session.hintsUsed[currentQuestion.id] ?? 1)
      : (session.hintsUsed[currentQuestion.id] ?? 0)
    : 0;
  const isSolutionRevealed = currentQuestion
    ? session.revealedQuestionIds.includes(currentQuestion.id)
    : false;

  const handleSubmit = () => {
    if (!currentQuestion || isExploring) return;
    const res = submitPracticeAnswer(session, draft);
    setLastFeedback(res.result);
    if (progressState.preferences.soundEffects) {
      try {
        const AudioContextConstructor = window.AudioContext;
        if (AudioContextConstructor) {
          feedbackAudioContext.current ??= new AudioContextConstructor();
          if (feedbackAudioContext.current.state === 'suspended') {
            void feedbackAudioContext.current.resume();
          }
          playProceduralSfx(
            feedbackAudioContext.current,
            res.result.outcome === 'correct' ? 'complete' : 'error',
          );
        }
      } catch {
        // Feedback remains available visually when audio is blocked.
      }
    }
    if (res.attempt) {
      addAttempt(res.attempt);
    }
    updateAndPersist(res.session);
  };

  const handleAdvance = () => {
    setLastFeedback(null);
    setIsExploring(false);
    updateAndPersist(advancePracticeSession(session));
  };

  return (
    <div
      data-testid="practice-lab"
      data-hydrated={hydrated ? 'true' : 'false'}
      className="study-essential-controls space-y-5"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <a
              href={`/unit/${lesson.unitId}`}
              className="text-sky-700 hover:underline font-semibold"
            >
              {lesson.unitId}
            </a>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <a
              href={`/lesson/${lesson.id}`}
              className="font-mono hover:underline text-slate-800"
            >
              {lesson.id}
            </a>
          </div>
          <h1 className="text-2xl font-bold text-slate-950 font-display">
            Practice Lab: {lesson.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['guided', 'independent', 'mastery'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => handleRestart(m)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                mode === m
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {MODE_LABELS[m]}
            </button>
          ))}
        </div>
      </div>

      {session.state === 'completed' ? (
        <section
          aria-label="Practice session summary"
          data-testid="practice-summary"
          className="rounded-2xl border border-emerald-200 bg-white p-6 space-y-5 shadow-xs"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-7 h-7 text-emerald-600" />
            <div>
              <h2 className="text-xl font-bold text-slate-950 font-display">
                Practice Set Complete
              </h2>
              <p className="text-sm text-slate-600">
                Finished {session.questions.length} questions in{' '}
                {MODE_LABELS[mode]}.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {lesson.objectives.map((obj) => {
              const objProg = progressState.objectives[obj.id];
              return (
                <div
                  key={obj.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {obj.id}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-100 text-sky-900 capitalize">
                      {objProg?.status ?? 'learning'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700">{obj.text}</p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => handleRestart(mode)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-sm font-semibold cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              New Practice Set
            </button>
            <a
              href={`/lesson/${lesson.id}`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold"
            >
              <PlayCircle className="w-4 h-4" />
              Review Lesson
            </a>
          </div>
        </section>
      ) : (
        currentQuestion && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-bold text-slate-900">
                  Question {session.currentIndex + 1} of{' '}
                  {session.questions.length}
                </span>
                <span className="font-mono text-sky-800 bg-sky-50 px-2 py-0.5 rounded">
                  {currentQuestion.objectiveId}
                </span>
                <span className="capitalize text-slate-600">
                  {currentQuestion.demand} · {currentQuestion.difficulty}
                </span>
              </div>

              <progress
                aria-label="Question progress"
                className="h-2.5 w-36 max-w-full study-progress"
                value={session.currentIndex + 1}
                max={session.questions.length}
              />
            </div>

            <QuestionView
              key={currentQuestion.id}
              question={currentQuestion}
              rawDraft={draft}
              onExplorationChange={handleExplorationChange}
              onChangeDraft={(nextRaw) =>
                updateAndPersist(
                  updatePracticeDraft(session, currentQuestion.id, nextRaw),
                )
              }
              disabled={false}
              idPrefix={`prac-${session.id}-${currentQuestion.id}`}
              reducedMotion={progressState.preferences.reducedMotion === 'on'}
              onSubmitEnter={handleSubmit}
              answerActions={
                <>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleSubmit}
                      data-testid="practice-submit"
                      disabled={isExploring}
                      aria-describedby={
                        isExploring ? 'explore-submit-help' : undefined
                      }
                      className="px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-sm font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {session.state === 'feedback'
                        ? 'Try Again / Re-check'
                        : 'Check Answer'}
                    </button>
                    {isExploring && (
                      <span
                        id="explore-submit-help"
                        className="text-xs text-slate-600"
                      >
                        Switch to Answer mode to submit. Exploring does not
                        create a graded attempt.
                      </span>
                    )}

                    {hintsRevealed < currentQuestion.hints.length && (
                      <button
                        type="button"
                        onClick={() =>
                          updateAndPersist(
                            requestPracticeHint(session, currentQuestion.id),
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        <Lightbulb className="w-4 h-4 text-amber-500" />
                        Hint ({hintsRevealed}/{currentQuestion.hints.length})
                      </button>
                    )}

                    {!isSolutionRevealed && (
                      <button
                        type="button"
                        onClick={() =>
                          updateAndPersist(
                            revealPracticeSolution(session, currentQuestion.id),
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                        Reveal Solution
                      </button>
                    )}

                    {session.state === 'feedback' && (
                      <button
                        type="button"
                        onClick={handleAdvance}
                        className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
                      >
                        {session.currentIndex + 1 >= session.questions.length
                          ? 'Finish Practice'
                          : 'Next Question'}
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  {hintsRevealed > 0 && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 space-y-1.5">
                      <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                        <HelpCircle className="w-4 h-4" />
                        Hints
                      </div>
                      <ul className="list-disc pl-5 text-xs text-amber-950 space-y-1">
                        {currentQuestion.hints
                          .slice(0, hintsRevealed)
                          .map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                      </ul>
                    </div>
                  )}

                  {lastFeedback && (
                    <div
                      role="status"
                      className={`rounded-xl p-3.5 border text-sm flex items-start gap-2.5 ${
                        lastFeedback.outcome === 'correct'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                          : lastFeedback.outcome === 'invalid'
                            ? 'bg-amber-50 border-amber-200 text-amber-950'
                            : 'bg-rose-50 border-rose-200 text-rose-950'
                      }`}
                    >
                      {lastFeedback.outcome === 'correct' ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="font-semibold capitalize">
                          {lastFeedback.outcome}
                        </div>
                        <div className="text-xs mt-0.5">
                          {lastFeedback.feedback}
                        </div>
                      </div>
                    </div>
                  )}

                  {isSolutionRevealed && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                      <div className="text-xs font-bold text-slate-900">
                        Worked Solution · Answer:{' '}
                        <span className="font-mono">
                          {formatAnswerBrief(currentQuestion.expected)}
                        </span>
                      </div>
                      <ol className="list-decimal pl-5 space-y-1 text-xs text-slate-700">
                        {currentQuestion.solution.map((step, i) => (
                          <li key={i}>
                            {step.text}
                            {step.equation ? (
                              <span className="ml-1.5 font-mono text-slate-900">
                                ({step.equation})
                              </span>
                            ) : null}
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </>
              }
            />
          </div>
        )
      )}
    </div>
  );
}
