import type { LessonDefinition } from '../types';
import { buildStandardLesson } from '../lesson-builder';
import {
  genL45A,
  genL45B,
  genL45C,
  genL46A,
  genL46B,
  genL46C,
} from '../../practice/generators/u15';

const SAMPLE_TABLE = {
  rowLabels: ['Year 5A', 'Year 5B'],
  columnLabels: ['Bus', 'Walk'],
  cells: [
    [
      { n: 18, d: 1 },
      { n: 12, d: 1 },
    ],
    [
      { n: 15, d: 1 },
      { n: 14, d: 1 },
    ],
  ],
  rowTotals: [
    { n: 30, d: 1 },
    { n: 29, d: 1 },
  ],
  columnTotals: [
    { n: 33, d: 1 },
    { n: 26, d: 1 },
  ],
};

const SAMPLE_TIMETABLE = {
  stops: ['Central', 'Museum', 'Harbour', 'Airport'],
  services: [
    { id: 'S1', minutes: [550, 568, 585, 610] },
    { id: 'S2', minutes: [580, null, 612, 635] },
    { id: 'S3', minutes: [615, 632, 650, 672] },
  ],
};

export const lessons: readonly LessonDefinition[] = [
  buildStandardLesson({
    id: 'L45',
    objectives: [
      {
        id: 'L45-A',
        text: 'Read individual entries and row/column totals from two-way tables.',
        prerequisiteIds: ['L08-A'],
        wrongReasoning:
          'Reading the wrong row or confusing row totals with interior cells.',
        correction:
          'Trace horizontally from the row label and vertically from the column label.',
        generator: genL45A,
      },
      {
        id: 'L45-B',
        text: 'Deduce missing entries in incomplete two-way tables using row and column totals.',
        prerequisiteIds: ['L45-A', 'L09-A'],
        wrongReasoning:
          'Subtracting a cell from the grand total instead of its specific row/column total.',
        correction:
          'Use the known total for that row or column and verify both totals agree.',
        generator: genL45B,
      },
      {
        id: 'L45-C',
        text: 'Compare two-way table frequencies and calculate differences cleanly.',
        prerequisiteIds: ['L45-A'],
        wrongReasoning: 'Adding compared frequencies instead of subtracting.',
        correction: 'Subtract the smaller frequency from the larger frequency.',
        generator: genL45C,
      },
    ],
    vocabulary: [
      {
        term: 'Two-way table',
        definition:
          'Grid organising data simultaneously by two categorical variables (rows and columns).',
      },
      {
        term: 'Marginal total',
        definition:
          'Row or column sum displayed along the outside edge of a table.',
      },
      {
        term: 'Grand total',
        definition:
          'Overall sum across every interior cell (matching both row-total sum and column-total sum).',
      },
    ],
    manipulatives: [
      {
        kind: 'table',
        id: 'l45-tbl',
        label: 'Two-Way Travel Table',
        instructions: 'Cross-check interior cells with row and column totals.',
        mode: 'explore',
        showAnswer: false,
        data: SAMPLE_TABLE,
        editableCells: [],
      },
    ],
    hookText:
      'Schools and sports leagues organise attendance and travel surveys cleanly in two-way tables.',
    modelSummary:
      'Every row adds to its right total, and every column adds to its bottom total.',
    extensionNote:
      'Row totals summed together must always equal column totals summed together!',
  }),
  buildStandardLesson({
    id: 'L46',
    objectives: [
      {
        id: 'L46-A',
        text: 'Read departure and arrival times for specific services in a timetable.',
        prerequisiteIds: ['L34-B'],
        wrongReasoning:
          'Reading across the wrong service column or missing blank stops (service skips).',
        correction: 'Follow one single service column downward carefully.',
        generator: genL46A,
      },
      {
        id: 'L46-B',
        text: 'Calculate journey durations from bus or train timetables.',
        prerequisiteIds: ['L46-A', 'L34-C'],
        wrongReasoning:
          'Subtracting HHMM digits in base 100 instead of base-60 minutes.',
        correction:
          'Bridge through the next whole hour using 60 minutes per hour.',
        generator: genL46B,
      },
      {
        id: 'L46-C',
        text: 'Select earliest or latest valid services satisfying arrival/departure constraints.',
        prerequisiteIds: ['L46-A'],
        wrongReasoning:
          'Picking a fast service that skips either the origin or destination stop.',
        correction:
          'Verify BOTH boarding stop and destination stop have listed times before choosing a service.',
        generator: genL46C,
      },
    ],
    vocabulary: [
      {
        term: 'Timetable',
        definition:
          'Schedule listing station rows and service columns in chronological order.',
      },
      {
        term: 'Direct service',
        definition:
          'Single route calling at both the boarding stop and destination stop.',
      },
      {
        term: 'Express skip',
        definition:
          'Blank entry (—) indicating the service passes that stop without stopping.',
      },
    ],
    manipulatives: [
      {
        kind: 'timetable',
        id: 'l46-tt',
        label: 'Metro Express Timetable',
        instructions:
          'Track departure, skips (—), and arrival times vertically down a service.',
        mode: 'explore',
        showAnswer: false,
        data: SAMPLE_TIMETABLE,
        highlightedServiceId: 'S1',
      },
    ],
    hookText:
      'Planning metro and bus journeys avoids missed connections and waiting on the wrong platform.',
    modelSummary: 'Columns represent single journeys; rows represent stations.',
    extensionNote:
      'Notice how express service S2 skips Museum (blank entry) to reach Harbour faster!',
  }),
];
