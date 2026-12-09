import { createServerFn } from '@tanstack/react-start';
import type { CurriculumBoard, ScienceStrand } from '@/lib/iprimary/schema';
import { learningRepository } from './learning-catalogue.server';

export interface HomeLibraryTopic {
  readonly id: string;
  readonly title: string;
  readonly unitTitle: string;
  readonly subjectId: string;
  readonly board: CurriculumBoard;
  readonly gradeLevel: 4 | 5;
  readonly strand?: ScienceStrand;
  readonly path: string;
  readonly objectivePreview: string;
  readonly objectiveCodes: readonly string[];
}

export const loadHomeTopics = createServerFn({ method: 'GET' }).handler(
  async (): Promise<HomeLibraryTopic[]> => {
    const catalogue = await learningRepository.load();
    return catalogue.allLessons().map((entry) => ({
      id: entry.lesson.id,
      title: entry.lesson.title,
      unitTitle: entry.unitTitle,
      subjectId: entry.subjectId,
      board: entry.board,
      gradeLevel: entry.gradeLevel ?? 4,
      strand: entry.strand,
      path: `${entry.yearId}/${entry.subjectId}/${entry.unitId}/${entry.lesson.id}`,
      objectivePreview: entry.lesson.objectives[0]?.text ?? entry.unitTitle,
      objectiveCodes: entry.objectiveCodes,
    }));
  },
);
