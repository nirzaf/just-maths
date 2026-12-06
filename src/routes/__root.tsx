import '@fontsource-variable/outfit';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';
import '../styles/globals.css';
import {
  createRootRoute,
  HeadContent,
  Link,
  Outlet,
  Scripts,
} from '@tanstack/react-router';

const pageTitle = 'Exploring Angles – Types, Measuring and Drawing | Studytomy';
const pageDescription =
  'Interactive HyperFrames animated mathematics lesson and protractor lab for Grade 5 students aged 10–11.';

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: pageTitle },
      { name: 'description', content: pageDescription },
      { property: 'og:title', content: pageTitle },
      { property: 'og:description', content: pageDescription },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: pageTitle },
      { name: 'twitter:description', content: pageDescription },
    ],
  }),
  component: RootDocument,
  notFoundComponent: NotFound,
});

function RootDocument() {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body
        suppressHydrationWarning
        className="font-sans bg-[#F8FAFC] text-slate-900 antialiased selection:bg-sky-200 selection:text-slate-900"
      >
        <Outlet />
        <Scripts />
      </body>
    </html>
  );
}

function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-6 py-16 text-slate-900">
      <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-xs font-mono font-semibold uppercase tracking-wider text-sky-600">
          404 · Page Not Found
        </p>
        <h1 className="mt-2 text-2xl font-bold font-display text-slate-900">
          Angle off the protractor
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          The page you are looking for does not exist in this Grade 5 Angles
          lesson.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
        >
          Return to Lesson Studio
        </Link>
      </div>
    </main>
  );
}
