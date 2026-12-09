import { noIndex } from '@/lib/iprimary/discovery';
import { createFileRoute } from '@tanstack/react-router';
import { ProgressDashboard } from '@/components/ProgressDashboard';

export const Route = createFileRoute('/progress')({
  head: () => ({
    meta: [{ title: 'Mastery & Progress | Studytomy Grade 5 Maths' }, noIndex],
  }),
  component: ProgressDashboard,
});
