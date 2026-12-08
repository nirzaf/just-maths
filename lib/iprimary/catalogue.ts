import {
  parseContentDocument,
  type Lesson,
  type Subject,
  type Year,
} from './schema';
import { ContentValidationError } from './validation';

export interface ContentInput {
  readonly file: string;
  readonly value: unknown;
}

export interface LessonAddress {
  readonly yearId: string;
  readonly subjectId: string;
  readonly unitId: string;
  readonly lessonId: string;
}

export interface LearningCatalogue {
  readonly years: readonly Year[];
  subjectsForYear(yearId: string): readonly Subject[];
  findLesson(address: LessonAddress): Lesson | undefined;
}

/** Content consumers need not know whether the catalogue came from files or a CMS. */
export interface LearningContentRepository {
  load(): Promise<LearningCatalogue>;
}

export type ProgressState = 'not_started' | 'in_progress' | 'completed';
export type LessonMode = 'read' | 'watch' | 'listen' | 'practise';
export interface QuestionProgress {
  readonly wrong: number;
  readonly last: 'correct' | 'incorrect';
}
export interface LessonProgressKey {
  readonly lessonId: string;
  readonly contentVersion: number;
  readonly assessmentVersion: number;
}
export interface LearningProgress extends LessonProgressKey {
  readonly schemaVersion: 1;
  readonly state: ProgressState;
  readonly correctRequiredCheckIds: readonly string[];
  readonly checks: Readonly<Record<string, QuestionProgress>>;
  readonly mode: LessonMode;
  readonly position: {
    readonly videoMsByBlock: Readonly<Record<string, number>>;
    readonly audioMs: number;
  };
}

export interface LearningProgressRepository {
  find(lessonId: string): Promise<LearningProgress | undefined>;
  save(progress: LearningProgress): Promise<void>;
}

export function makeCatalogue(
  inputs: readonly ContentInput[],
  options: { mediaExists?: (asset: string) => boolean } = {},
): LearningCatalogue {
  if (!inputs.length)
    throw new ContentValidationError(
      'content/iprimary',
      '$',
      'no content documents found',
    );
  const years = new Map<string, Year>();
  const subjects = new Map<string, Subject[]>();
  const lessonPaths = new Map<string, string>();
  const parsed = inputs.map(({ file, value }) => ({
    file,
    document: parseContentDocument({
      file,
      value,
      field: '$',
      mediaExists: options.mediaExists,
    }),
  }));
  for (const { file, document: doc } of parsed) {
    if (doc.kind !== 'year') continue;
    if (years.has(doc.id))
      throw new ContentValidationError(
        file,
        '$.id',
        `duplicate year ID "${doc.id}"`,
      );
    years.set(doc.id, doc);
  }
  if (!years.size)
    throw new ContentValidationError(
      'content/iprimary',
      '$',
      'at least one year is required',
    );

  for (const { file, document: doc } of parsed) {
    if (doc.kind !== 'subject') continue;
    if (!years.has(doc.yearId))
      throw new ContentValidationError(
        file,
        '$.yearId',
        `unknown year ID "${doc.yearId}"`,
      );
    const siblings = subjects.get(doc.yearId) ?? [];
    if (siblings.some(({ id }) => id === doc.id)) {
      throw new ContentValidationError(
        file,
        '$.id',
        `duplicate subject ID "${doc.id}" for "${doc.yearId}"`,
      );
    }
    if (doc.status === 'available' && !doc.units.length) {
      throw new ContentValidationError(
        file,
        '$.units',
        'an available subject must have at least one unit',
      );
    }
    siblings.push(doc);
    subjects.set(doc.yearId, siblings);
    for (const [ui, unit] of doc.units.entries()) {
      if (doc.status === 'available' && !unit.lessons.length) {
        throw new ContentValidationError(
          file,
          `$.units[${ui}].lessons`,
          'an available unit must have at least one lesson',
        );
      }
      for (const [li, lesson] of unit.lessons.entries()) {
        const field = `$.units[${ui}].lessons[${li}].id`;
        const previous = lessonPaths.get(lesson.id);
        if (previous) {
          throw new ContentValidationError(
            file,
            field,
            `duplicate lesson ID "${lesson.id}"; already defined at ${previous}`,
          );
        }
        lessonPaths.set(lesson.id, `${file}:${field}`);
      }
    }
  }

  const byOrder = <T extends { id: string; order: number }>(a: T, b: T) =>
    a.order - b.order || a.id.localeCompare(b.id, 'en-GB');
  const sortedYears = [...years.values()].sort(byOrder);
  for (const entries of subjects.values()) {
    entries.sort(byOrder);
    for (const subject of entries) {
      subject.units.sort(byOrder);
      for (const unit of subject.units) unit.lessons.sort(byOrder);
    }
  }
  return {
    years: sortedYears,
    subjectsForYear: (yearId) => subjects.get(yearId) ?? [],
    findLesson: ({ yearId, subjectId, unitId, lessonId }) =>
      subjects
        .get(yearId)
        ?.find((s) => s.id === subjectId)
        ?.units.find((u) => u.id === unitId)
        ?.lessons.find((l) => l.id === lessonId),
  };
}
