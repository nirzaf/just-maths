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

const pageTitle = 'Grade 5 Edexcel Maths | Studytomy Portal';
const pageDescription =
  'Grade 5 Pearson Edexcel iPrimary mathematics lessons, animated videos, SVG manipulatives, mastery practice labs, and assessments.';

export const Route = createRootRoute({
  head: () => ({
    links: [{ rel: 'icon', type: 'image/png', href: '/studytomy-logo.png' }],
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: pageTitle },
      { name: 'description', content: pageDescription },
      { property: 'og:title', content: pageTitle },
      { property: 'og:description', content: pageDescription },
      { property: 'og:type', content: 'website' },
    ],
  }),
  component: RootDocument,
  notFoundComponent: NotFound,
});

function RootDocument() {
  return (
    <html lang="en-GB">
      <head>
        <HeadContent />
      </head>
      <body
        suppressHydrationWarning
        className="font-sans bg-slate-50 text-slate-900 antialiased selection:bg-sky-200 selection:text-slate-900"
      >
        <div id="app-shell-root" className="min-h-screen flex flex-col">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:rounded-lg focus:bg-slate-900 focus:text-white focus:text-xs"
          >
            Skip to main content
          </a>
          <header className="sticky top-0 z-30 border-b border-brand-maize bg-brand-prussian text-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-14 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <Link
                to="/"
                className="inline-flex items-center gap-2 font-display font-bold text-base tracking-tight hover:text-brand-maize"
              >
                <img
                  src="/studytomy-logo.png"
                  alt=""
                  width={36}
                  height={36}
                  className="size-9 shrink-0 rounded-lg bg-white p-0.5 object-contain"
                />
                Studytomy Grade 5 Maths
              </Link>
              <nav
                aria-label="Primary navigation"
                className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm font-semibold"
              >
                <Link
                  to="/"
                  className="text-brand-bone hover:text-white [&[aria-current=page]]:text-brand-maize"
                >
                  Curriculum
                </Link>
                <Link
                  to="/learn"
                  className="inline-flex min-h-12 items-center text-brand-bone hover:text-white [&[aria-current=page]]:text-brand-maize"
                >
                  Learning library
                </Link>
                <Link
                  to="/assessment/$unitId"
                  params={{ unitId: 'diagnostic' }}
                  className="text-brand-bone hover:text-white [&[aria-current=page]]:text-brand-maize"
                >
                  Diagnostic
                </Link>
                <Link
                  to="/progress"
                  className="text-brand-bone hover:text-white [&[aria-current=page]]:text-brand-maize"
                >
                  Progress
                </Link>
              </nav>
            </div>
          </header>
          <main
            id="main-content"
            className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6"
          >
            <Outlet />
          </main>
        </div>
        <Scripts />
      </body>
    </html>
  );
}

export function NotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-6 py-12 text-slate-900">
      <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm space-y-4">
        <p className="text-xs font-mono font-semibold uppercase tracking-wider text-sky-600">
          404 · Not Found
        </p>
        <h1 className="text-2xl font-bold font-display text-slate-900">
          Let’s find another topic
        </h1>
        <p className="text-sm text-slate-600">
          The requested unit, lesson, or assessment is not in the Grade 5
          curriculum.
        </p>
        <Link
          to="/"
          className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
        >
          Browse Curriculum
        </Link>
      </div>
    </div>
  );
}
