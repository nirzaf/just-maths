import { createFileRoute } from '@tanstack/react-router';
import { ProgressDashboard } from '@/components/ProgressDashboard';
import { seo } from '@/lib/seo/metadata';

export const Route = createFileRoute('/progress')({
  head: () =>
    seo({
      title: 'Mastery & Progress – Year 5 Maths | Studytomy',
      description:
        'View your local Year 5 Maths and Science mastery progress on Studytomy.',
      path: '/progress',
      noindex: true,
      nofollow: true,
    }),
  component: ProgressDashboard,
});
