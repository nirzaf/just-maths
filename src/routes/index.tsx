import { createFileRoute, redirect } from '@tanstack/react-router';
import { ExploreLibrary } from '@/components/ExploreLibrary';

export const Route = createFileRoute('/')({
  validateSearch: (search) => ({
    ...(typeof search.scene === 'string' ? { scene: search.scene } : {}),
    ...(typeof search.view === 'string' ? { view: search.view } : {}),
    ...(typeof search.autostart === 'string'
      ? { autostart: search.autostart }
      : {}),
  }),
  beforeLoad: ({ search }) => {
    if (search.scene || search.view || search.autostart) {
      throw redirect({
        to: '/lessons/$slug',
        params: { slug: 'angles' },
        search,
        replace: true,
      });
    }
  },
  component: ExploreLibrary,
});
