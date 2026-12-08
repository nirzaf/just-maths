import { createServerFn } from '@tanstack/react-start';
import {
  buildLearningNavigation,
  MAX_LEARNING_PATH_LENGTH,
} from '@/lib/iprimary/navigation';
import { learningRepository } from './learning-catalogue.server';

export const loadLearningNavigation = createServerFn({ method: 'GET' })
  .validator((value: unknown) =>
    typeof value === 'string' && value.length <= MAX_LEARNING_PATH_LENGTH
      ? value
      : null,
  )
  .handler(async ({ data }) => {
    if (data === null) return null;
    return (
      buildLearningNavigation(await learningRepository.load(), data) ?? null
    );
  });
