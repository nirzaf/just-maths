import type { LessonDefinition } from '../types';
import { buildStandardLesson } from '../lesson-builder';
import {
  genL07A,
  genL07B,
  genL07C,
  genL08A,
  genL08B,
  genL08C,
} from '../../practice/generators/u03';

export const lessons: readonly LessonDefinition[] = [
  buildStandardLesson({
    id: 'L07',
    objectives: [
      {
        id: 'L07-A',
        text: 'Add and subtract large multiples mentally using known place-value facts.',
        prerequisiteIds: ['L01-B'],
        wrongReasoning:
          'Losing or adding an extra zero when combining multiples of 1,000.',
        correction:
          'Compute with the leading digits first, then attach the matching unit zeroes.',
        generator: genL07A,
      },
      {
        id: 'L07-B',
        text: 'Use rounding before calculating to estimate sums and differences.',
        prerequisiteIds: ['L03-A'],
        wrongReasoning:
          'Rounding one number to the nearest 100 and the other to the nearest 10,000.',
        correction:
          'Round both numbers to the same chosen step before estimating.',
        generator: genL07B,
      },
      {
        id: 'L07-C',
        text: 'Compare two multi-term totals using efficient mental strategies.',
        prerequisiteIds: ['L07-A'],
        wrongReasoning: 'Comparing only the largest addend in each pair.',
        correction:
          'Sum each group completely before subtracting to find the difference.',
        generator: genL07C,
      },
    ],
    vocabulary: [
      {
        term: 'Estimate',
        definition: 'An approximate calculation made using rounded values.',
      },
      {
        term: 'Compensation',
        definition:
          'Adjusting one addend up and the other down by equal amounts.',
      },
      {
        term: 'Multiple',
        definition: 'The product of a number and an integer.',
      },
    ],
    manipulatives: [
      {
        kind: 'number-line',
        id: 'l07-nl',
        label: 'Mental Jump Line',
        instructions:
          'Add or subtract thousands cleanly using known number bonds.',
        mode: 'explore',
        showAnswer: false,
        min: { n: 0, d: 1 },
        max: { n: 60000, d: 1 },
        step: { n: 10000, d: 1 },
        points: [{ id: 'p', value: { n: 24000, d: 1 }, label: '24,000' }],
      },
    ],
    hookText:
      'Strong mental maths lets you sanity-check receipts and calculator totals in seconds.',
    modelSummary:
      'Round to a matching step for fast estimates, or operate on scaled base facts.',
    extensionNote:
      'Use compensation (e.g. +2,998 = +3,000 − 2) whenever numbers lie just below a round multiple.',
  }),
  buildStandardLesson({
    id: 'L08',
    objectives: [
      {
        id: 'L08-A',
        text: 'Add whole numbers with more than 4 digits using formal column addition.',
        prerequisiteIds: ['L07-A'],
        wrongReasoning:
          'Aligning digits from the left edge instead of aligning the ones column.',
        correction:
          'Always right-align the ones digits before adding columns from right to left.',
        generator: genL08A,
      },
      {
        id: 'L08-B',
        text: 'Find missing addends in column addition equations using the inverse operation.',
        prerequisiteIds: ['L08-A'],
        wrongReasoning: 'Adding the given sum and known addend together.',
        correction:
          'Subtract the known part from the total to find the missing part.',
        generator: genL08B,
      },
      {
        id: 'L08-C',
        text: 'Check formal column addition answers using rounding estimates.',
        prerequisiteIds: ['L07-B', 'L08-A'],
        wrongReasoning:
          'Accepting a 6-digit answer when an estimate shows the sum should be 5 digits.',
        correction:
          'Compare the exact sum against a nearest-1,000 rounded estimate.',
        generator: genL08C,
      },
    ],
    vocabulary: [
      { term: 'Addend', definition: 'A number being added to another.' },
      {
        term: 'Carry (regroup)',
        definition:
          'Moving ten from one column into one unit of the column on the left.',
      },
      { term: 'Sum', definition: 'The result of adding two or more numbers.' },
    ],
    manipulatives: [
      {
        kind: 'column',
        id: 'l08-col',
        label: 'Column Addition Grid',
        instructions: 'Add right to left and carry any sum >= 10.',
        mode: 'explore',
        showAnswer: false,
        op: 'add',
        operands: [
          { n: 48625, d: 1 },
          { n: 27490, d: 1 },
        ],
        visibleStep: 2,
      },
    ],
    hookText:
      'Formal column addition handles huge 5- and 6-digit totals reliably.',
    modelSummary:
      'Right-align place-value columns and regroup whenever a column sum reaches 10 or more.',
    extensionNote:
      'Notice how checking the units digit and a rounded estimate catches almost every slip.',
  }),
];
