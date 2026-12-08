import type { LearningCatalogue, LessonProgressKey } from './catalogue';
import type { Lesson, Subject } from './schema';
import { isContentId, MAX_CONTENT_ID_LENGTH } from './validation';

const MAX_SEGMENTS = 4;
export const MAX_LEARNING_PATH_LENGTH =
  MAX_SEGMENTS * MAX_CONTENT_ID_LENGTH + MAX_SEGMENTS - 1;

type Entry = { id: string; title: string };
type LinkItem = { path: string; label: string };
type Card = LinkItem & {
  subject?: Pick<Subject, 'title' | 'icon' | 'accent'>;
  note?: string;
  progress?: { kind: 'lesson' | 'group'; lessons: LessonProgressKey[] };
};

export interface LearningNavigation {
  title: string;
  eyebrow: string;
  introduction: string;
  breadcrumbs: LinkItem[];
  cards: Card[];
  empty?: string;
  objectives?: string[];
  previous?: LinkItem;
  next?: LinkItem;
}

const link = (path: string, { title }: Entry): LinkItem => ({
  path,
  label: title,
});

const progressKey = (lesson: Lesson): LessonProgressKey => ({
  lessonId: lesson.id,
  contentVersion: lesson.contentVersion,
  assessmentVersion: lesson.assessmentVersion,
});
const unitProgress = (lessons: readonly Lesson[]) => ({
  kind: 'group' as const,
  lessons: lessons.map(progressKey),
});

export function buildLearningNavigation(
  catalogue: LearningCatalogue,
  path: string,
): LearningNavigation | undefined {
  const home = { path: '', label: 'Learning library' };
  if (path === '') {
    return {
      title: home.label,
      eyebrow: 'Studytomy · Years 4 and 5',
      introduction: 'Choose your year to find a subject.',
      breadcrumbs: [home],
      cards: catalogue.years.map((year) => link(year.id, year)),
    };
  }

  const parts = path.split('/');
  if (parts.length > MAX_SEGMENTS || parts.some((part) => !isContentId(part))) {
    return undefined;
  }
  const [yearId, subjectId, unitId, lessonId] = parts;
  const year = catalogue.years.find(({ id }) => id === yearId);
  if (!year) return undefined;
  const subjects = catalogue.subjectsForYear(yearId);
  const breadcrumbs = [home, link(yearId, year)];
  if (!subjectId) {
    return {
      title: year.title,
      eyebrow: 'Choose a subject',
      introduction: 'What would you like to learn?',
      breadcrumbs,
      cards: subjects.map((subject) => ({
        ...link(`${yearId}/${subject.id}`, subject),
        subject: {
          title: subject.title,
          icon: subject.icon,
          accent: subject.accent,
        },
        note: subject.status === 'planned' ? 'Coming soon' : undefined,
        progress:
          subject.status === 'available'
            ? unitProgress(subject.units.flatMap((unit) => unit.lessons))
            : undefined,
      })),
      empty: 'There are no subjects for this year yet.',
    };
  }

  const subject = subjects.find(({ id }) => id === subjectId);
  if (!subject) return undefined;
  const subjectPath = `${yearId}/${subjectId}`;
  breadcrumbs.push(link(subjectPath, subject));
  if (!unitId) {
    return {
      title: subject.title,
      eyebrow: year.title,
      introduction:
        subject.status === 'planned'
          ? 'We are getting these lessons ready.'
          : 'Pick a unit to see its lessons.',
      breadcrumbs,
      cards:
        subject.status === 'planned'
          ? []
          : subject.units.map((unit) => ({
              ...link(`${subjectPath}/${unit.id}`, unit),
              progress: unitProgress(unit.lessons),
            })),
      empty:
        subject.status === 'planned'
          ? 'This subject is coming soon.'
          : 'There are no units to show yet.',
    };
  }

  // Planned subjects must not expose lesson material by a guessed URL.
  if (subject.status !== 'available') return undefined;
  const unit = subject.units.find(({ id }) => id === unitId);
  if (!unit) return undefined;
  const unitPath = `${subjectPath}/${unitId}`;
  breadcrumbs.push(link(unitPath, unit));
  if (!lessonId) {
    return {
      title: unit.title,
      eyebrow: `${year.title} · ${subject.title}`,
      introduction: 'Choose a lesson to find out what you will learn.',
      breadcrumbs,
      cards: unit.lessons.map((lesson) => ({
        ...link(`${unitPath}/${lesson.id}`, lesson),
        progress: { kind: 'lesson' as const, lessons: [progressKey(lesson)] },
      })),
      empty: 'There are no lessons in this unit yet.',
    };
  }

  const lesson = catalogue.findLesson({ yearId, subjectId, unitId, lessonId });
  if (!lesson) return undefined;
  breadcrumbs.push(link(path, lesson));
  const lessons = subject.units.flatMap((sibling) =>
    sibling.lessons.map((entry) =>
      link(`${subjectPath}/${sibling.id}/${entry.id}`, entry),
    ),
  );
  const index = lessons.findIndex((item) => item.path === path);
  return {
    title: lesson.title,
    eyebrow: `${year.title} · ${subject.title}`,
    introduction: 'Here is what you will learn.',
    breadcrumbs,
    cards: [],
    objectives: lesson.objectives.map(({ text }) => text),
    previous: lessons[index - 1],
    next: lessons[index + 1],
  };
}
