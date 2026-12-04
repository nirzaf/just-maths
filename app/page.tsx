import { LessonStudio } from '@/components/LessonStudio';
import { SCENES } from '@/lib/lesson-timeline';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ scene?: string; view?: string; autostart?: string }>;
}) {
  const params = await searchParams;
  const sceneNum = Number(params.scene);
  const initialTime =
    sceneNum >= 1 && sceneNum <= SCENES.length
      ? SCENES[sceneNum - 1].startSec + 0.5
      : 0;
  const initialView = params.view === 'lab' ? 'lab' : 'video';
  const initialAutoStart = params.autostart === '1';

  return (
    <LessonStudio
      initialTime={initialTime}
      initialView={initialView}
      initialAutoStart={initialAutoStart}
    />
  );
}
