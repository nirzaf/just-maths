import type { Lesson } from './schema';

type Block = Lesson['blocks'][number];
export type ReadableBlock = Exclude<Block, { kind: 'video' | 'practice' }>;
export type VideoBlock = Extract<Block, { kind: 'video' }>;

export function projectLessonViewer(lesson: Lesson) {
  return {
    id: lesson.id,
    videos: lesson.blocks.filter((block) => block.kind === 'video'),
    reading: lesson.blocks.filter(
      (block) => block.kind !== 'video' && block.kind !== 'practice',
    ),
    narration: lesson.narration,
  };
}

export type LessonViewerData = ReturnType<typeof projectLessonViewer>;

export function sectionAt(
  sections: readonly { startMs: number; endMs: number }[],
  seconds: number,
): number {
  const ms = seconds * 1000;
  return sections.findIndex(
    ({ startMs, endMs }) => startMs <= ms && ms < endMs,
  );
}

export function rewindTen(seconds: number): number {
  return Math.max(0, Number.isFinite(seconds) ? seconds - 10 : 0);
}

export function chooseLocalEnglishVoice<
  T extends { localService: boolean; lang: string },
>(voices: readonly T[]): T | undefined {
  const local = voices.filter(({ localService }) => localService);
  return (
    local.find(({ lang }) => /^en[-_]gb$/i.test(lang)) ??
    local.find(({ lang }) => /^en([-_]|$)/i.test(lang))
  );
}
