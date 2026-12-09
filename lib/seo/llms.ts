import { curriculumManifest } from '@/lib/curriculum/manifest';
import type { LearningCatalogue } from '@/lib/iprimary/catalogue';
import { publicLibraryUrls } from '@/lib/iprimary/discovery';
import { buildLearningNavigation } from '@/lib/iprimary/navigation';
import { SITE_NAME, SITE_ORIGIN } from './metadata';

function toLearnRelativePath(url: string): string {
  const withoutOrigin = url.startsWith(SITE_ORIGIN)
    ? url.slice(SITE_ORIGIN.length)
    : url;
  return withoutOrigin.replace(/^\/learn\/?/, '');
}

export function buildLlmsTxt(catalogue: LearningCatalogue): string {
  const lines: string[] = [
    `# ${SITE_NAME}`,
    '',
    '> Free primary Year 4 and Year 5 Science and Maths lessons, interactive visual models, and practice exercises in British English (en-GB).',
    '',
    '## Search and Discovery',
    `- [XML Sitemap](${SITE_ORIGIN}/sitemap.xml): Canonical index of all public Year 5 Maths and Learning Library URLs.`,
    `- [Full Lesson Index](${SITE_ORIGIN}/llms-full.txt): Expanded Markdown index of every unit, lesson, and learning objective.`,
    `- [AI Search Endpoint](${SITE_ORIGIN}/.well-known/search?q={query}): Query site content as Markdown (Cloudflare AI Search).`,
    '',
    '## Year 5 Maths Curriculum (8 Strands, 16 Units, 48 Lessons)',
    `- [Year 5 Maths Learning Studio](${SITE_ORIGIN}/): Complete overview of all 16 units across 8 primary Maths strands.`,
  ];

  for (const strand of curriculumManifest.strands) {
    const units = curriculumManifest.units.filter(
      (unit) => unit.strandId === strand.id,
    );
    const unitLinks = units
      .map(
        (unit) => `[${unit.id}: ${unit.title}](${SITE_ORIGIN}/unit/${unit.id})`,
      )
      .join(', ');
    lines.push(
      `- **${strand.title}** (${strand.officialStrand}): ${unitLinks}`,
    );
  }

  lines.push(
    '',
    '## Primary Learning Library (Year 4 & Year 5 Science and Maths)',
    `- [Learning Library Home](${SITE_ORIGIN}/learn): Browse Year 4 and Year 5 subjects and units.`,
  );

  for (const year of catalogue.years) {
    for (const subject of catalogue.subjectsForYear(year.id)) {
      if (subject.status !== 'available' || subject.units.length === 0)
        continue;
      const subjectUrl = `${SITE_ORIGIN}/learn/${year.id}/${subject.id}`;
      lines.push(
        `- [${year.title} ${subject.title}](${subjectUrl}): ${subject.units.length} units covering ${subject.units.map((u) => u.title).join(', ')}.`,
      );
    }
  }

  return `${lines.join('\n')}\n`;
}

export function buildLlmsFullTxt(catalogue: LearningCatalogue): string {
  const lines: string[] = [
    `# ${SITE_NAME} — Full Public Lesson Index`,
    '',
    `> Structured Markdown catalogue for ${SITE_ORIGIN}/. All public lessons are free and accessible without login.`,
    '',
    '## Year 5 Maths Lessons',
  ];

  for (const unit of curriculumManifest.units) {
    const strand = curriculumManifest.strands.find(
      (s) => s.id === unit.strandId,
    );
    lines.push(
      '',
      `### ${unit.id}: ${unit.title}${strand ? ` (${strand.title})` : ''}`,
      `Unit URL: ${SITE_ORIGIN}/unit/${unit.id}`,
    );
    for (const lessonId of unit.lessonIds) {
      const lesson = curriculumManifest.lessons.find((l) => l.id === lessonId);
      if (!lesson) continue;
      lines.push(
        `- [${lesson.id}: ${lesson.title}](${SITE_ORIGIN}/lesson/${lesson.id}) — ${lesson.shortDescription}`,
      );
    }
  }

  lines.push('', '## Primary Learning Library Lessons (Year 4 & Year 5)');

  const libraryUrls = publicLibraryUrls(catalogue);
  for (const url of libraryUrls) {
    const relPath = toLearnRelativePath(url);
    const view = buildLearningNavigation(catalogue, relPath);
    if (!view || !view.objectives || view.objectives.length === 0) continue;
    lines.push(
      `- [${view.title}](${url}) — ${view.introduction} Objectives: ${view.objectives.join('; ')}`,
    );
  }

  return `${lines.join('\n')}\n`;
}
