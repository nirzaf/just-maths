import type { Metadata } from 'next';
import { Outfit, Plus_Jakarta_Sans, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-outfit',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Exploring Angles – Types, Measuring and Drawing | Studytomy',
  description:
    'Interactive HyperFrames animated mathematics lesson and protractor lab for Grade 5 students aged 10–11.',
  openGraph: {
    title: 'Exploring Angles – Types, Measuring and Drawing | Studytomy',
    description:
      'Interactive HyperFrames animated mathematics lesson and protractor lab for Grade 5 students aged 10–11.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Exploring Angles – Types, Measuring and Drawing | Studytomy',
    description:
      'Interactive HyperFrames animated mathematics lesson and protractor lab for Grade 5 students aged 10–11.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${plusJakarta.variable} ${ibmPlexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="font-sans bg-[#F8FAFC] text-slate-900 antialiased selection:bg-sky-200 selection:text-slate-900"
      >
        {children}
      </body>
    </html>
  );
}
