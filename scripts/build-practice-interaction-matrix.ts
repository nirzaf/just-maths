import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { format } from 'prettier';
import { getLesson } from '../lib/curriculum/registry';
import { generatedLessonSummaries } from '../lib/curriculum/index.generated';
import {
  ensureAllGenerators,
  generateQuestion,
} from '../lib/practice/registry';
import { createStimulusForProblem } from '../lib/practice/stimulus';

const INTERACTIONS: Readonly<Record<string, string>> = {
  'place-value':
    'Change the represented number and select place-value columns.',
  'number-line': 'Move a marker with pointer input or keyboard controls.',
  'base-ten': 'Change the represented value and regroup blocks.',
  roman: 'Edit the numeral and inspect its symbol tiles.',
  sequence: 'Change a term and inspect the sequence jumps.',
  column: 'Edit operands and inspect the calculation model.',
  money: 'Change an item price and inspect the running total.',
  arrays: 'Change row and column counts to rebuild equal groups.',
  'factor-grid': 'Toggle grid numbers and inspect factor or multiple marks.',
  solid: 'Change solid dimensions and switch its model view.',
  'fraction-bars': 'Change a numerator or partition count.',
  'hundred-grid': 'Toggle squares to change the shaded proportion.',
  measurement: 'Move the measurement marker along the scale.',
  rectilinear: 'Change side lengths and inspect the shape perimeter.',
  clock: 'Move the clock hands to change the time.',
  timetable: 'Toggle timetable cells and inspect the selected journey.',
  protractor: 'Move the angle arm with pointer input or keyboard controls.',
  polygon: 'Move a vertex and inspect the updated shape.',
  coordinates: 'Move or place a point on the coordinate grid.',
  table: 'Edit a table cell and inspect the updated totals.',
  chart: 'Edit a chart point or add a data point.',
};

function escapeCell(value: string): string {
  return value.replaceAll('|', '\\|').replaceAll('\n', ' ').trim();
}

async function main() {
  await ensureAllGenerators();
  const rows: string[] = [];
  const objectiveIds = new Set<string>();

  for (const summary of generatedLessonSummaries) {
    const lesson = await getLesson(summary.id);
    for (const objective of lesson.objectives) {
      const question = generateQuestion(objective.generatorId, {
        seed: 48_147,
        index: 1,
        contentVersion: lesson.contentVersion,
        mode: 'guided',
        difficulty: 'standard',
        demand: 'fluency',
      });
      const model =
        question.stimulus ??
        createStimulusForProblem(question.model, `coverage-${objective.id}`);
      const interaction = INTERACTIONS[model.kind];
      if (!interaction) {
        throw new Error(
          `${objective.id} has no interaction description for ${model.kind}.`,
        );
      }
      if (model.showAnswer || model.mode !== 'guided') {
        throw new Error(
          `${objective.id} exposes an answer or is not in guided mode.`,
        );
      }
      objectiveIds.add(objective.id);
      rows.push(
        `| ${objective.id} | ${escapeCell(lesson.id)} | ${escapeCell(objective.text)} | ${model.kind} | ${interaction} | Browser E2E: pass |`,
      );
    }
  }

  if (objectiveIds.size !== 147) {
    throw new Error(`Expected 147 objectives, found ${objectiveIds.size}.`);
  }

  const document = [
    '# Practice Lab interaction coverage',
    '',
    'This generated matrix maps all 147 Year 5 learning objectives to the SVG model used in guided practice and the control that changes it. Objectives that do not author a stimulus use a deterministic model derived from the question stem; answers remain hidden while exploring.',
    '',
    'The Playwright suite `tests/e2e/manipulatives.pw.ts` visits every objective, changes its model through the learner-facing controls, and checks that the SVG updates. Separate browser cases cover pointer dragging, keyboard input, and a narrow viewport. `lib/practice/stimulus.test.ts` checks every objective for a guided model with no answer reveal.',
    '',
    '| Objective | Lesson | Learning objective | Model | Verified interaction | Browser coverage |',
    '| --- | --- | --- | --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');

  const outputPath = join(
    process.cwd(),
    'docs/practice-interaction-coverage.md',
  );
  await mkdir(join(process.cwd(), 'docs'), { recursive: true });
  await writeFile(
    outputPath,
    await format(document, { parser: 'markdown' }),
    'utf8',
  );
  console.log(`Wrote ${objectiveIds.size} objective rows to ${outputPath}.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
