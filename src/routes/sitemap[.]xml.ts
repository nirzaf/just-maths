import { createFileRoute } from '@tanstack/react-router';
import { librarySitemap } from '@/lib/iprimary/discovery';
import { learningRepository } from '@/src/server/learning-catalogue.server';

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: async () =>
        new Response(librarySitemap(await learningRepository.load()), {
          headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
          },
        }),
    },
  },
});
