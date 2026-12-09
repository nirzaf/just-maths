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

import { organizationJsonLd, websiteJsonLd } from '@/lib/seo/jsonld';
import { SITE_ORIGIN } from '@/lib/seo/metadata';

const pageTitle = 'Studytomy | Year 5 Maths & Primary Learning Library';
const pageDescription =
  'Free primary Year 4 and Year 5 Science and Maths lessons, interactive practice, and assessments.';

export const Route = createRootRoute({
  head: () => ({
    links: [
      { rel: 'icon', type: 'image/png', href: '/studytomy-logo.png' },
      {
        rel: 'alternate',
        type: 'text/plain',
        href: `${SITE_ORIGIN}/llms.txt`,
        title: 'LLMs Index',
      },
    ],
    scripts: [
      {
        type: 'application/ld+json',
        children: JSON.stringify(organizationJsonLd()),
      },
      {
        type: 'application/ld+json',
        children: JSON.stringify(websiteJsonLd()),
      },
    ],
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: pageTitle },
      { name: 'description', content: pageDescription },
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
          <header className="study-header z-30 border-b border-white/15 lg:sticky lg:top-0">
            <div className="mx-auto flex max-w-[1440px] flex-col gap-1 px-4 py-2 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
              <Link
                to="/learn"
                className="inline-flex w-fit items-center gap-3 font-display text-xl font-bold tracking-tight"
              >
                <img
                  src="/studytomy-logo.png"
                  alt=""
                  width={40}
                  height={40}
                  fetchPriority="high"
                  className="size-10 shrink-0 rounded-lg bg-white object-contain"
                />
                Studytomy
              </Link>
              <nav
                aria-label="Primary navigation"
                className="study-navigation grid grid-cols-2 gap-1 text-sm font-semibold sm:flex sm:flex-wrap"
              >
                <Link to="/learn">Learning library</Link>
                <Link to="/" activeOptions={{ exact: true }}>
                  Maths curriculum
                </Link>
                <Link
                  to="/assessment/$unitId"
                  params={{ unitId: 'diagnostic' }}
                >
                  Assessments
                </Link>
                <Link to="/progress">My progress</Link>
              </nav>
            </div>
          </header>
          <main
            id="main-content"
            className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 sm:py-7"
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
        <p className="text-sm font-semibold text-sky-600">Page not found</p>
        <h1 className="text-2xl font-bold font-display text-slate-900">
          Let’s find another topic
        </h1>
        <p className="text-sm text-slate-600">
          This address does not match a lesson, unit or assessment.
        </p>
        <Link
          to="/learn"
          className="inline-flex min-h-12 items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
        >
          Browse the learning library
        </Link>
      </div>
    </div>
  );
}
