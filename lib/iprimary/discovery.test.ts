import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  canonicalLibraryUrl,
  libraryHead,
  librarySitemap,
  noIndex,
  publicLibraryUrls,
} from './discovery';
import { fileLearningRepository } from './files';
import { buildLearningNavigation } from './navigation';

test('the sitemap uses only canonical routes with available lesson content', async () => {
  const base = await fileLearningRepository(
    'content/iprimary',
    'public',
  ).load();
  const maths = base.subjectsForYear('year-4')[0];
  const science = base
    .subjectsForYear('year-4')
    .find(({ id }) => id === 'science');
  assert.ok(science);
  const catalogue = {
    ...base,
    subjectsForYear: (year: string) =>
      year === 'year-4'
        ? [
            maths,
            { ...science, id: 'empty', units: [] },
            { ...science, id: 'planned', status: 'planned' as const },
            {
              ...science,
              units: [
                ...science.units,
                { id: 'empty-unit', title: 'Empty', order: 999, lessons: [] },
              ],
            },
          ]
        : base.subjectsForYear(year),
  };
  const urls = publicLibraryUrls(catalogue);
  assert.ok(
    urls.includes(
      canonicalLibraryUrl('year-4/science/states-of-matter/y4-water-states'),
    ),
  );
  assert.ok(
    urls.every((url) => !/\/(?:empty|empty-unit|planned)(?:\/|$)/.test(url)),
  );
  assert.equal(new Set(urls).size, urls.length);
  assert.equal(librarySitemap(catalogue).match(/<loc>/g)?.length, urls.length);
  assert.ok(
    libraryHead(
      buildLearningNavigation(catalogue, 'year-4/planned'),
      false,
    ).meta.includes(noIndex),
  );
});
