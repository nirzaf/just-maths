import { useState } from 'react';
import { ArrowRight, Check, RotateCcw, Target } from 'lucide-react';
import type { LessonCatalogEntry } from '@/lib/lesson-library';

export function TopicPracticeLab({ lesson }: { lesson: LessonCatalogEntry }) {
  const questions = lesson.practice ?? [];
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [completed, setCompleted] = useState(false);
  const question = questions[questionIndex];

  const restart = () => {
    setQuestionIndex(0);
    setSelectedAnswer('');
    setChecked(false);
    setScore(0);
    setCompleted(false);
  };

  const checkAnswer = () => {
    if (!question || !selectedAnswer || checked) return;
    setChecked(true);
    if (selectedAnswer === question.correctAnswer) {
      setScore((currentScore) => currentScore + 1);
    }
  };

  const moveForward = () => {
    if (questionIndex === questions.length - 1) {
      setCompleted(true);
      return;
    }
    setQuestionIndex((currentIndex) => currentIndex + 1);
    setSelectedAnswer('');
    setChecked(false);
  };

  if (!question) return null;

  return (
    <section
      id="practice-lab"
      aria-labelledby="practice-heading"
      className="scroll-mt-6 border-t border-slate-200 bg-white"
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid gap-7 lg:grid-cols-[0.75fr_1.25fr] lg:items-start">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1.5 text-sm font-semibold text-violet-900 ring-1 ring-violet-200">
              <Target aria-hidden="true" className="size-4" />
              Practice lab
            </span>
            <h2
              id="practice-heading"
              className="mt-3 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl"
            >
              Try it for yourself.
            </h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
              Use what you learned in the video. Choose an answer, check your
              thinking, then move on to the next question.
            </p>
            <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <span className="rounded-full bg-slate-100 px-3 py-1.5">
                Question {Math.min(questionIndex + 1, questions.length)} of{' '}
                {questions.length}
              </span>
              <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-900">
                Score {score}/{questions.length}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 shadow-sm sm:p-6">
            {completed ? (
              <div className="py-5 text-center sm:py-9" aria-live="polite">
                <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-100 text-emerald-800">
                  <Check aria-hidden="true" className="size-7" />
                </span>
                <h3 className="mt-4 font-display text-xl font-bold text-slate-950">
                  Practice complete
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  You answered {score} out of {questions.length} correctly on
                  your first check.
                </p>
                <button
                  type="button"
                  onClick={restart}
                  className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-bold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-700 focus-visible:ring-offset-2"
                >
                  <RotateCcw aria-hidden="true" className="size-4" />
                  Practise again
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-wide text-violet-800">
                    Question {questionIndex + 1}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-slate-500">
                    {questionIndex + 1} / {questions.length}
                  </span>
                </div>
                <h3 className="mt-3 text-lg font-bold leading-7 text-slate-950 sm:text-xl">
                  {question.question}
                </h3>

                <div
                  role="radiogroup"
                  aria-label="Answer choices"
                  className="mt-5 grid gap-2.5"
                >
                  {question.options.map((option, optionIndex) => {
                    const optionId =
                      'practice-' +
                      lesson.slug +
                      '-' +
                      questionIndex +
                      '-' +
                      optionIndex;
                    const isSelected = selectedAnswer === option;
                    const isCorrectOption = option === question.correctAnswer;
                    const stateClass =
                      checked && isCorrectOption
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                        : checked && isSelected
                          ? 'border-rose-300 bg-rose-50 text-rose-950'
                          : isSelected
                            ? 'border-sky-500 bg-sky-50 text-sky-950'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50';

                    return (
                      <div key={optionId}>
                        <input
                          id={optionId}
                          type="radio"
                          name={'practice-' + lesson.slug + '-' + questionIndex}
                          value={option}
                          checked={isSelected}
                          disabled={checked}
                          onChange={() => setSelectedAnswer(option)}
                          className="peer sr-only"
                        />
                        <label
                          htmlFor={optionId}
                          className={`flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-sky-600 peer-focus-visible:ring-offset-2 ${stateClass} ${checked ? 'cursor-default' : ''}`}
                        >
                          <span>{option}</span>
                          {checked && isCorrectOption && (
                            <Check
                              aria-hidden="true"
                              className="size-4 shrink-0 text-emerald-700"
                            />
                          )}
                        </label>
                      </div>
                    );
                  })}
                </div>

                {checked && (
                  <div
                    id="practice-feedback"
                    role="status"
                    aria-live="polite"
                    className={`mt-4 rounded-xl p-4 text-sm leading-6 ${
                      selectedAnswer === question.correctAnswer
                        ? 'bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200'
                        : 'bg-amber-50 text-amber-950 ring-1 ring-amber-200'
                    }`}
                  >
                    <p className="font-bold">
                      {selectedAnswer === question.correctAnswer
                        ? 'That’s right!'
                        : 'Not quite. Here’s how to think about it.'}
                    </p>
                    <p className="mt-1">{question.explanation}</p>
                    {selectedAnswer !== question.correctAnswer && (
                      <p className="mt-1 font-semibold">
                        Correct answer: {question.correctAnswer}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  {!checked ? (
                    <button
                      type="button"
                      onClick={checkAnswer}
                      disabled={!selectedAnswer}
                      className="inline-flex min-h-11 items-center justify-center rounded-xl bg-sky-600 px-5 text-sm font-bold text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
                    >
                      Check answer
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={moveForward}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-bold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-700 focus-visible:ring-offset-2"
                    >
                      {questionIndex === questions.length - 1
                        ? 'Finish practice'
                        : 'Next question'}
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
