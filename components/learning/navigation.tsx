import { Link, useRouter } from '@tanstack/react-router';
import { ArrowRight, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { curriculumManifest } from '@/lib/curriculum/manifest';
import { generatedLessonSummaries } from '@/lib/curriculum/index.generated';
import type { LearningNavigation } from '@/lib/iprimary/navigation';
import { progressFor, progressLabels } from '@/lib/iprimary/local-progress';
import { learningProgress, useLearningStorage } from './use-progress';
import type { LessonViewerData } from '@/lib/iprimary/viewer';
import { LessonViewer } from './lesson-viewer';
import {
  LearningCard,
  LearningState,
  LearningSurface,
  SubjectBadge,
} from './primitives';
import './navigation.css';

function LibraryLink({
  path,
  children,
  className,
}: {
  path: string;
  children: ReactNode;
  className: string;
}) {
  return path ? (
    <Link
      className={className}
      to="/learn/$"
      params={{ _splat: path }}
      activeOptions={{ exact: true }}
    >
      {children}
    </Link>
  ) : (
    <Link className={className} to="/learn" activeOptions={{ exact: true }}>
      {children}
    </Link>
  );
}

function ExistingMathsLessons() {
  return (
    <section
      aria-labelledby="existing-maths-lessons"
      className="ls-library-objectives"
    >
      <h2 id="existing-maths-lessons">Full Year 5 Maths and Practice Lab</h2>
      <p>
        Browse all {generatedLessonSummaries.length} existing lessons by unit.
        Each lesson has an interactive Practice Lab.
      </p>
      {curriculumManifest.units.map((unit) => (
        <details key={unit.id}>
          <summary className="ls-route-link">{unit.title}</summary>
          <ul className="ls-library-grid">
            {generatedLessonSummaries
              .filter((lesson) => lesson.unitId === unit.id)
              .map((lesson) => (
                <li key={lesson.id}>
                  <Link
                    className="ls-route-link"
                    to="/lesson/$lessonId"
                    params={{ lessonId: lesson.id }}
                  >
                    {lesson.title}
                  </Link>
                  <Link
                    className="ls-route-link"
                    to="/practice/$lessonId"
                    params={{ lessonId: lesson.id }}
                    aria-label={`Practise: ${lesson.title}`}
                  >
                    Practise
                  </Link>
                </li>
              ))}
          </ul>
        </details>
      ))}
    </section>
  );
}

export function LearningNavigationPage({
  view,
}: {
  view: LearningNavigation & { viewer?: LessonViewerData };
}) {
  const ready = useLearningStorage();
  const currentPath = view.breadcrumbs.at(-1)?.path ?? '';
  const continuation =
    ready && currentPath === '' ? learningProgress.continuation() : undefined;
  return (
    <LearningSurface className="ls-library">
      {view.breadcrumbs.length > 1 && (
        <nav aria-label="Breadcrumb">
          <ol className="ls-breadcrumbs">
            {view.breadcrumbs.map((item, index) => (
              <li
                key={item.path}
                data-current={index === view.breadcrumbs.length - 1}
              >
                {index > 0 && <ChevronRight aria-hidden="true" />}
                {index === view.breadcrumbs.length - 1 ? (
                  <span aria-current="page">{item.label}</span>
                ) : (
                  <LibraryLink className="ls-route-link" path={item.path}>
                    {item.label}
                  </LibraryLink>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="ls-library-hero">
        <p>{view.eyebrow}</p>
        <h1 tabIndex={-1}>{view.title}</h1>
        <p>{view.introduction}</p>
      </div>

      {continuation && (
        <LearningCard className="ls-continue-card">
          <h2>Continue learning</h2>
          <LibraryLink className="ls-route-link" path={continuation.path}>
            {continuation.title}
          </LibraryLink>
          <p>Last lesson on this device.</p>
        </LearningCard>
      )}
      {view.cards.length > 0 && (
        <ul className="ls-library-grid">
          {view.cards.map((card) => {
            const stats = ready ? card.progress : undefined;
            const states = stats?.lessons.map(
              (key) =>
                progressFor(learningProgress.readLesson(key.lessonId), key)
                  .state,
            );
            const label = !states?.length
              ? undefined
              : stats?.kind === 'lesson'
                ? progressLabels[states[0]]
                : `${states.filter((state) => state === 'completed').length} of ${states.length} lessons complete`;
            return (
              <li key={card.path}>
                <LibraryLink className="ls-library-card" path={card.path}>
                  <span>
                    {card.subject ? (
                      <SubjectBadge subject={card.subject} />
                    ) : (
                      <strong>{card.label}</strong>
                    )}
                    {(card.note ?? label) && (
                      <span className="ls-library-note">
                        {card.note ?? label}
                      </span>
                    )}
                  </span>
                  <ArrowRight aria-hidden="true" />
                </LibraryLink>
              </li>
            );
          })}
        </ul>
      )}
      {view.cards.length === 0 && view.empty && (
        <LearningState state="empty" title={view.empty}>
          Choose another section using the links above.
        </LearningState>
      )}

      {view.objectives && (
        <>
          <section
            className="ls-library-objectives"
            aria-labelledby="learning-objectives"
          >
            <h2 id="learning-objectives">What you will learn</h2>
            <ul>
              {view.objectives.map((objective, index) => (
                <li key={index}>{objective}</li>
              ))}
            </ul>
          </section>
          {view.viewer && (
            <LessonViewer
              key={view.viewer.id}
              data={view.viewer}
              path={currentPath}
              title={view.title}
            />
          )}
          {(view.previous || view.next) && (
            <nav className="ls-library-neighbours" aria-label="Other lessons">
              {view.previous && (
                <LibraryLink
                  className="ls-route-link"
                  path={view.previous.path}
                >
                  Previous: {view.previous.label}
                </LibraryLink>
              )}
              {view.next && (
                <LibraryLink className="ls-route-link" path={view.next.path}>
                  Next: {view.next.label}
                </LibraryLink>
              )}
            </nav>
          )}
        </>
      )}
      {currentPath === 'year-5/maths' && <ExistingMathsLessons />}
      <Link className="ls-route-link ls-maths-return" to="/">
        Open the existing Grade 5 Maths library
      </Link>
    </LearningSurface>
  );
}

export function LearningNavMissing() {
  return (
    <LearningSurface className="ls-library">
      <h1 tabIndex={-1}>We couldn’t find that page</h1>
      <p>Choose a year to find what is available.</p>
      <LibraryLink className="ls-route-link" path="">
        Back to the learning library
      </LibraryLink>
    </LearningSurface>
  );
}

export function LearningNavLoading() {
  return (
    <LearningSurface className="ls-library">
      <LearningState state="loading" />
    </LearningSurface>
  );
}

export function LearningNavError() {
  const router = useRouter();
  return (
    <LearningSurface className="ls-library">
      <h1 tabIndex={-1}>The learning library didn’t load</h1>
      <LearningState state="error" retry={() => void router.invalidate()} />
      <LibraryLink className="ls-route-link" path="">
        Back to the learning library
      </LibraryLink>
    </LearningSurface>
  );
}
