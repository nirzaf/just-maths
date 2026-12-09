import { createServerFn } from '@tanstack/react-start';
import {
  buildLearningNavigation,
  MAX_LEARNING_PATH_LENGTH,
  resolveLessonAddress,
  type BoardFilter,
  type GradeFilter,
} from '@/lib/iprimary/navigation';
import { isPublicLibraryPath } from '@/lib/iprimary/discovery';
import { projectLessonViewer } from '@/lib/iprimary/viewer';
import { learningRepository } from './learning-catalogue.server';

export interface LearningNavQuery {
  readonly path: string;
  readonly board?: BoardFilter;
  readonly grade?: GradeFilter;
}

function parseNavInput(value: unknown): LearningNavQuery | null {
  if (typeof value === 'string') {
    return value.length <= MAX_LEARNING_PATH_LENGTH ? { path: value } : null;
  }
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  if (
    typeof raw.path !== 'string' ||
    raw.path.length > MAX_LEARNING_PATH_LENGTH
  ) {
    return null;
  }
  const board =
    raw.board === 'edexcel-iprimary' ||
    raw.board === 'cambridge-primary' ||
    raw.board === 'combined'
      ? raw.board
      : undefined;
  const grade =
    raw.grade === '4' || raw.grade === '5' || raw.grade === 'all'
      ? raw.grade
      : undefined;
  return { path: raw.path, board, grade };
}

export const loadLearningNavigation = createServerFn({ method: 'GET' })
  .validator(parseNavInput)
  .handler(async ({ data }) => {
    if (data === null) return null;
    const catalogue = await learningRepository.load();
    const navigation = buildLearningNavigation(catalogue, data.path, {
      board: data.board,
      grade: data.grade,
    });
    if (!navigation) return null;
    const indexable = isPublicLibraryPath(catalogue, data.path);
    if (!navigation.objectives)
      return { ...navigation, indexable, viewer: undefined };

    const address = resolveLessonAddress(catalogue, data.path);
    const lesson = address ? catalogue.findLesson(address) : undefined;
    return {
      ...navigation,
      indexable,
      viewer: lesson
        ? projectLessonViewer(lesson, {
            board: address?.board,
            frameworkVersion:
              address?.subject?.frameworkVersion ??
              address?.year?.frameworkVersion,
            gradeLevel: navigation.metadata?.gradeLevel,
            subjectId: address?.subjectId,
            strand: navigation.metadata?.strand,
          })
        : undefined,
    };
  });
