import { createFileRoute } from '@tanstack/react-router';
import { LessonStudio } from '@/components/LessonStudio';
import { SCENES } from '@/lib/lesson-timeline';

export const Route = createFileRoute('/')({
  validateSearch: (search) => ({
    ...(typeof search.scene === 'string' ? { scene: search.scene } : {}),
    ...(typeof search.view === 'string' ? { view: search.view } : {}),
    ...(typeof search.autostart === 'string'
      ? { autostart: search.autostart }
      : {}),
  }),
  component: HomePage,
});

function HomePage() {
  const params = Route.useSearch();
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
