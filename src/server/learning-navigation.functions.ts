import { createServerFn } from '@tanstack/react-start';
import {
  buildLearningNavigation,
  MAX_LEARNING_PATH_LENGTH,
} from '@/lib/iprimary/navigation';
import { projectLessonViewer } from '@/lib/iprimary/viewer';
import { learningRepository } from './learning-catalogue.server';

export const loadLearningNavigation = createServerFn({ method: 'GET' })
  .validator((value: unknown) =>
    typeof value === 'string' && value.length <= MAX_LEARNING_PATH_LENGTH
      ? value
      : null,
  )
  .handler(async ({ data }) => {
    if (data === null) return null;
    const catalogue = await learningRepository.load();
    const navigation = buildLearningNavigation(catalogue, data);
    if (!navigation) return null;
    if (!navigation.objectives) return { ...navigation, viewer: undefined };

    const [yearId, subjectId, unitId, lessonId] = data.split('/');
    const lesson = catalogue.findLesson({
      yearId,
      subjectId,
      unitId,
      lessonId,
    });
    return {
      ...navigation,
      viewer: lesson ? projectLessonViewer(lesson) : undefined,
    };
  });
