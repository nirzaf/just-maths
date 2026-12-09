import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileLearningRepository } from './files';
import { validateScienceLesson } from './science-validator';

test('Grade 4 Science covers Edexcel Year 4 (7 units, 8 lessons) and Cambridge Stage 4 (8 units, 11 lessons) cleanly', async () => {
  const catalogue = await fileLearningRepository('content/iprimary', 'public', [
    'content/boards',
  ]).load();

  const edexcelY4 = catalogue
    .subjectsForBoard('edexcel-iprimary', 4)
    .find((s) => s.id === 'science');
  assert.ok(edexcelY4);
  assert.equal(edexcelY4.units.length, 7);
  const edexcelLessons = edexcelY4.units.flatMap((u) => u.lessons);
  assert.equal(edexcelLessons.length, 8);

  const cambridgeS4 = catalogue
    .subjectsForBoard('cambridge-primary', 4)
    .find((s) => s.id === 'science');
  assert.ok(cambridgeS4);
  assert.equal(cambridgeS4.units.length, 8);
  const cambridgeLessons = cambridgeS4.units.flatMap((u) => u.lessons);
  assert.equal(cambridgeLessons.length, 11);

  // Strict validation on all Grade 4 Science lessons (new lessons >= 6 questions, existing sample >= 5)
  const grade4Entries = catalogue
    .allLessons()
    .filter((entry) => entry.subjectId === 'science' && entry.gradeLevel === 4);
  assert.equal(grade4Entries.length, 19);

  for (const entry of grade4Entries) {
    const minQ = entry.lesson.id === 'y4-water-states' ? 5 : 6;
    const issues = validateScienceLesson(entry, {
      strictCoverage: true,
      minQuestionsPerLesson: minQ,
    });
    assert.deepEqual(
      issues,
      [],
      `Unexpected issues in ${entry.lesson.id}: ${JSON.stringify(issues)}`,
    );
  }

  // Verify Cambridge Stage 4 strand/code coverage
  const cambridgeCodes = new Set(
    grade4Entries
      .filter((e) => e.board === 'cambridge-primary')
      .flatMap((e) => e.objectiveCodes),
  );
  for (const prefix of [
    '4Bs',
    '4Bp',
    '4Be',
    '4Cm',
    '4Cp',
    '4Cc',
    '4Pf',
    '4Ps',
    '4Pe',
    '4ESp',
    '4ESs',
    '4TWS',
    '4SIC',
  ]) {
    assert.ok(
      [...cambridgeCodes].some((code) => code.startsWith(prefix)),
      `Missing Cambridge Stage 4 objective family ${prefix}`,
    );
  }

  // Verify cross-board canonical topic linking
  for (const canonicalId of [
    'variation-classification-keys',
    'skeleton-muscles-movement',
    'habitats-food-chains-webs',
    'states-of-matter-water-changes',
    'simple-circuits-conductors',
  ]) {
    const linked = catalogue.lessonsByCanonicalTopic(canonicalId);
    const boards = new Set(linked.map((e) => e.board));
    assert.ok(
      boards.has('edexcel-iprimary') && boards.has('cambridge-primary'),
      `Expected both boards linked for canonicalTopicId "${canonicalId}"`,
    );
  }
});
