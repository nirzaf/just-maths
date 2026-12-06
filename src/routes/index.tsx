import { createFileRoute, redirect } from '@tanstack/react-router';
import { ExploreLibrary } from '@/components/ExploreLibrary';
import { resolveLegacyHomeRedirect } from '@/lib/routes';

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>) => ({
    ...(typeof search.lesson === 'string' ? { lesson: search.lesson } : {}),
    ...(typeof search.scene === 'string' || typeof search.scene === 'number'
      ? { scene: String(search.scene) }
      : {}),
    ...(typeof search.view === 'string' ? { view: search.view } : {}),
    ...(typeof search.autostart === 'string' ||
    typeof search.autostart === 'number' ||
    typeof search.autostart === 'boolean'
      ? { autostart: String(search.autostart) }
      : {}),
  }),
  beforeLoad: ({ search }) => {
    const legacy = resolveLegacyHomeRedirect(search);
    if (legacy) {
      throw redirect({
        to: legacy.to,
        params: { lessonId: legacy.lessonId },
        search: legacy.search,
        replace: true,
      });
    }
  },
  component: ExploreLibrary,
});
