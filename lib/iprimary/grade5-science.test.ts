import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileLearningRepository } from './files';
import { validateScienceLesson } from './science-validator';

test('Grade 5 Science covers Edexcel Year 5 (6 units, 8 lessons) and Cambridge Stage 5 (8 units, 10 lessons) cleanly', async () => {
  const catalogue = await fileLearningRepository('content/iprimary', 'public', [
    'content/boards',
  ]).load();

  const edexcelY5 = catalogue
    .subjectsForBoard('edexcel-iprimary', 5)
    .find((s) => s.id === 'science');
  assert.ok(edexcelY5);
  assert.equal(edexcelY5.units.length, 6);
  const edexcelLessons = edexcelY5.units.flatMap((u) => u.lessons);
  assert.equal(edexcelLessons.length, 8);

  const cambridgeS5 = catalogue
    .subjectsForBoard('cambridge-primary', 5)
    .find((s) => s.id === 'science');
  assert.ok(cambridgeS5);
  assert.equal(cambridgeS5.units.length, 8);
  const cambridgeLessons = cambridgeS5.units.flatMap((u) => u.lessons);
  assert.equal(cambridgeLessons.length, 10);

  // Strict validation on all Grade 5 Science lessons (new lessons >= 6 questions, preserved samples >= 5)
  const grade5Entries = catalogue
    .allLessons()
    .filter((entry) => entry.subjectId === 'science' && entry.gradeLevel === 5);
  assert.equal(grade5Entries.length, 18);

  const preservedFiveQuestionIds = new Set([
    'y5-plant-adaptations',
    'y5-friction',
  ]);
  for (const entry of grade5Entries) {
    const minQ = preservedFiveQuestionIds.has(entry.lesson.id) ? 5 : 6;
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

  // Verify Cambridge Stage 5 objective families
  const cambridgeCodes = new Set(
    grade5Entries
      .filter((e) => e.board === 'cambridge-primary')
      .flatMap((e) => e.objectiveCodes),
  );
  for (const prefix of [
    '5Bs',
    '5Bp',
    '5Be',
    '5Cm',
    '5Cp',
    '5Cc',
    '5Pf',
    '5Ps',
    '5Pe',
    '5ESp',
    '5ESc',
    '5ESs',
    '5TWS',
    '5SIC',
  ]) {
    assert.ok(
      [...cambridgeCodes].some((code) => code.startsWith(prefix)),
      `Missing Cambridge Stage 5 objective family ${prefix}`,
    );
  }

  // Verify cross-board canonical topic linking
  for (const canonicalId of [
    'plant-adaptations-habitats',
    'flower-structure-life-cycle',
    'human-digestion-balanced-diet',
    'dissolving-solutions-separating-mixtures',
    'forces-friction-resistance-upthrust',
    'earth-orbit-seasons-moon-phases',
  ]) {
    const linked = catalogue.lessonsByCanonicalTopic(canonicalId);
    const boards = new Set(linked.map((e) => e.board));
    assert.ok(
      boards.has('edexcel-iprimary') && boards.has('cambridge-primary'),
      `Expected both boards linked for canonicalTopicId "${canonicalId}"`,
    );
  }
});
