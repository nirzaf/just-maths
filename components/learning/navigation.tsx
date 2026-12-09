import { Link, useNavigate, useRouter } from '@tanstack/react-router';
import { ArrowRight, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { curriculumManifest } from '@/lib/curriculum/manifest';
import { generatedLessonSummaries } from '@/lib/curriculum/index.generated';
import {
  BOARD_LABELS,
  type BoardFilter,
  type GradeFilter,
  type LearningNavigation,
} from '@/lib/iprimary/navigation';
import { progressFor, progressLabels } from '@/lib/iprimary/local-progress';
import {
  crossBoardMastery,
  learningProgress,
  useCrossBoardMastery,
  useLearningStorage,
} from './use-progress';
import type { LessonViewerData } from '@/lib/iprimary/viewer';
import { getCanonicalTopicMastery } from '@/lib/progress/unified';
import { LessonViewer } from './lesson-viewer';
import {
  LearningCard,
  LearningState,
  LearningSurface,
  SubjectBadge,
} from './primitives';
import './navigation.css';

interface LearnSearch {
  board?: BoardFilter;
  grade?: GradeFilter;
}

const STRAND_LABELS: Record<string, string> = {
  biology: 'Biology',
  chemistry: 'Chemistry',
  physics: 'Physics',
  'earth-and-space': 'Earth & Space',
  'scientific-enquiry': 'Scientific Enquiry',
  'science-in-context': 'Science in Context',
};

function LibraryLink({
  path,
  search,
  children,
  className,
}: {
  path: string;
  search?: LearnSearch;
  children: ReactNode;
  className: string;
}) {
  return path ? (
    <Link
      className={className}
      to="/learn/$"
      params={{ _splat: path }}
      search={search}
      activeOptions={{ exact: true }}
    >
      {children}
    </Link>
  ) : (
    <Link
      className={className}
      to="/learn"
      search={search}
      activeOptions={{ exact: true }}
    >
      {children}
    </Link>
  );
}

function BoardGradeSelector({
  board,
  grade,
}: {
  board: BoardFilter;
  grade: GradeFilter;
}) {
  const navigate = useNavigate();

  function setBoardFilter(nextBoard: BoardFilter) {
    void navigate({
      to: '/learn',
      search: (prev) => {
        const currentGrade = (prev as LearnSearch | undefined)?.grade ?? grade;
        return {
          ...(nextBoard !== 'combined' ? { board: nextBoard } : {}),
          ...(currentGrade && currentGrade !== 'all'
            ? { grade: currentGrade }
            : {}),
        };
      },
    });
  }

  function setGradeFilter(nextGrade: GradeFilter) {
    void navigate({
      to: '/learn',
      search: (prev) => {
        const currentBoard = (prev as LearnSearch | undefined)?.board ?? board;
        return {
          ...(currentBoard !== 'combined' ? { board: currentBoard } : {}),
          ...(nextGrade !== 'all' ? { grade: nextGrade } : {}),
        };
      },
    });
  }

  return (
    <section
      aria-label="Curriculum board and grade filter"
      className="ls-filter-bar"
    >
      <div
        className="ls-filter-group"
        role="group"
        aria-label="Curriculum board"
      >
        <span className="ls-filter-label">Board:</span>
        {(
          [
            ['combined', 'Combined View'],
            ['edexcel-iprimary', 'Edexcel iPrimary'],
            ['cambridge-primary', 'Cambridge Primary 0097'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            className="ls-filter-pill"
            aria-pressed={board === value}
            onClick={() => setBoardFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="ls-filter-group" role="group" aria-label="Grade level">
        <span className="ls-filter-label">Grade:</span>
        {(
          [
            ['all', 'All Grades'],
            ['4', 'Grade 4'],
            ['5', 'Grade 5'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            className="ls-filter-pill"
            aria-pressed={grade === value}
            onClick={() => setGradeFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>
    </section>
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
  search,
}: {
  view: LearningNavigation & { viewer?: LessonViewerData };
  search?: LearnSearch;
}) {
  const ready = useLearningStorage();
  const { mastery } = useCrossBoardMastery();
  const currentPath = view.breadcrumbs.at(-1)?.path ?? '';
  const activeBoard: BoardFilter = search?.board ?? 'combined';
  const activeGrade: GradeFilter = search?.grade ?? 'all';
  const continuation =
    ready && currentPath === '' ? learningProgress.continuation() : undefined;

  const lessonCanonicalSummary =
    ready && view.metadata?.canonicalTopicId && view.metadata?.board
      ? getCanonicalTopicMastery(
          mastery,
          view.metadata.canonicalTopicId,
          view.metadata.board,
          view.metadata.objectiveCodes ?? [],
        )
      : undefined;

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
                  <LibraryLink
                    className="ls-route-link"
                    path={item.path}
                    search={search}
                  >
                    {item.label}
                  </LibraryLink>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}

      {currentPath === '' && (
        <BoardGradeSelector board={activeBoard} grade={activeGrade} />
      )}

      <div className="ls-library-hero">
        <p>{view.eyebrow}</p>
        <h1 tabIndex={-1}>{view.title}</h1>
        <p>{view.introduction}</p>
        {(view.metadata?.board ||
          view.metadata?.strand ||
          (view.metadata?.objectiveCodes &&
            view.metadata.objectiveCodes.length > 0)) && (
          <div className="ls-meta-badges">
            {view.metadata.board && (
              <span className="ls-meta-badge">
                {BOARD_LABELS[view.metadata.board]}
              </span>
            )}
            {view.metadata.strand && (
              <span className="ls-meta-badge">
                {STRAND_LABELS[view.metadata.strand] ?? view.metadata.strand}
              </span>
            )}
            {view.metadata.objectiveCodes?.map((code) => (
              <span key={code} className="ls-meta-code">
                {code}
              </span>
            ))}
          </div>
        )}
      </div>

      {lessonCanonicalSummary?.sharedConceptMastered && (
        <LearningCard className="ls-continue-card">
          <h2>Cross-board concept mastery</h2>
          <p>
            Mastered via{' '}
            {lessonCanonicalSummary.completedBoards
              .map((b) => BOARD_LABELS[b])
              .join(', ')}
            .{' '}
            {lessonCanonicalSummary.pendingObjectiveCodes.length > 0
              ? `Board-specific objectives still pending here: ${lessonCanonicalSummary.pendingObjectiveCodes.join(', ')}.`
              : 'All objectives for this board are complete.'}
          </p>
        </LearningCard>
      )}

      {continuation && (
        <LearningCard className="ls-continue-card">
          <h2>Continue learning</h2>
          <LibraryLink
            className="ls-route-link"
            path={continuation.path}
            search={search}
          >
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

            const sharedMastered =
              ready && card.metadata?.canonicalTopicId && card.metadata?.board
                ? getCanonicalTopicMastery(
                    crossBoardMastery.read(),
                    card.metadata.canonicalTopicId,
                    card.metadata.board,
                    card.metadata.objectiveCodes ?? [],
                  ).sharedConceptMastered
                : false;

            const strandLabel = card.metadata?.strand
              ? STRAND_LABELS[card.metadata.strand]
              : undefined;

            return (
              <li key={card.path}>
                <LibraryLink
                  className="ls-library-card"
                  path={card.path}
                  search={search}
                >
                  <span>
                    {card.subject ? (
                      <SubjectBadge subject={card.subject} />
                    ) : (
                      <strong>{card.label}</strong>
                    )}
                    {strandLabel && (
                      <span className="ls-library-note">{strandLabel}</span>
                    )}
                    {(card.note ?? label) && (
                      <span className="ls-library-note">
                        {card.note ?? label}
                      </span>
                    )}
                    {sharedMastered && states?.[0] !== 'completed' && (
                      <span className="ls-library-note">
                        Shared concept mastered on another board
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
                  search={search}
                >
                  Previous: {view.previous.label}
                </LibraryLink>
              )}
              {view.next && (
                <LibraryLink
                  className="ls-route-link"
                  path={view.next.path}
                  search={search}
                >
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
