import { useEffect, useSyncExternalStore } from 'react';
import {
  createLocalLearningProgress,
  progressFor,
} from '@/lib/iprimary/local-progress';
import type { LessonProgressKey } from '@/lib/iprimary/catalogue';

export const learningProgress = createLocalLearningProgress(
  () => window.localStorage,
);
const serverRevision = () => 0;

let subscriberCount = 0;
function subscribe(listener: () => void) {
  if (subscriberCount++ === 0)
    window.addEventListener('storage', learningProgress.storageChanged);
  const remove = learningProgress.subscribe(listener);
  return () => {
    remove();
    if (--subscriberCount === 0)
      window.removeEventListener('storage', learningProgress.storageChanged);
  };
}

export function useLearningStorage() {
  return (
    useSyncExternalStore(subscribe, learningProgress.snapshot, serverRevision) >
    0
  );
}

export function useLessonProgress(
  key: LessonProgressKey,
  path: string,
  title: string,
) {
  const ready = useLearningStorage();
  const { lessonId, contentVersion, assessmentVersion } = key;
  useEffect(() => {
    learningProgress.recordVisit(
      { lessonId, contentVersion, assessmentVersion },
      { path, title },
    );
  }, [lessonId, contentVersion, assessmentVersion, path, title]);
  return {
    ready,
    persistent: !ready || learningProgress.hasStorage(),
    progress: progressFor(
      ready ? learningProgress.readLesson(lessonId) : undefined,
      key,
    ),
  };
}
