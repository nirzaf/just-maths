import type { LessonDefinition } from '../types';
import { buildStandardLesson } from '../lesson-builder';
import {
  genL43A,
  genL43B,
  genL43C,
  genL44A,
  genL44B,
  genL44C,
} from '../../practice/generators/u14';

export const lessons: readonly LessonDefinition[] = [
  buildStandardLesson({
    id: 'L43',
    objectives: [
      {
        id: 'L43-A',
        text: 'Reflect single points across vertical mirror lines (x = k) on a grid.',
        prerequisiteIds: ['L41-A'],
        wrongReasoning:
          'Shifting by a fixed offset or changing y when reflecting across a vertical mirror.',
        correction:
          'Perpendicular distance to a vertical mirror x = k leaves y fixed and reflects x -> 2k − x.',
        generator: genL43A,
      },
      {
        id: 'L43-B',
        text: 'Reflect segments and shapes across horizontal mirror lines (y = k).',
        prerequisiteIds: ['L43-A'],
        wrongReasoning:
          'Translating the shape instead of flipping orientation perpendicular to the mirror.',
        correction:
          'Keep x unchanged and step equal distance to the opposite side of y = k.',
        generator: genL43B,
      },
      {
        id: 'L43-C',
        text: 'Find perpendicular distances and relative sides from mirror lines without a grid.',
        prerequisiteIds: ['L43-A'],
        wrongReasoning:
          'Forgetting to take absolute difference when point x < mirror k.',
        correction: 'Distance = |x − k|; left means x < k, right means x > k.',
        generator: genL43C,
      },
    ],
    vocabulary: [
      {
        term: 'Reflection',
        definition:
          'A mirror transformation reversing orientation while preserving exact size and shape.',
      },
      {
        term: 'Mirror line',
        definition:
          'Line of reflection equidistant from every original vertex and its image.',
      },
      {
        term: 'Perpendicular distance',
        definition: 'Shortest 90° distance from a vertex to the mirror line.',
      },
    ],
    manipulatives: [
      {
        kind: 'coordinates',
        id: 'l43-coord',
        label: 'Mirror Reflection Grid',
        instructions:
          'Count perpendicular squares to the mirror line and repeat on the other side.',
        mode: 'explore',
        showAnswer: false,
        xMin: 0,
        xMax: 10,
        yMin: 0,
        yMax: 10,
        gridVisible: true,
        points: [{ id: 'P', point: { x: 3, y: 6 } }],
        mirror: { axis: 'x', at: 5 },
      },
    ],
    hookText:
      'Mirrors flip shapes cleanly while keeping every vertex the exact same perpendicular distance away.',
    modelSummary:
      'Every vertex and its reflected image sit equidistant on opposite sides of the mirror line.',
    extensionNote:
      'Notice a point sitting directly ON the mirror line stays fixed in place under reflection!',
  }),
  buildStandardLesson({
    id: 'L44',
    objectives: [
      {
        id: 'L44-A',
        text: 'Translate a single point right, left, up, and down on a coordinate grid.',
        prerequisiteIds: ['L41-B'],
        wrongReasoning:
          'Subtracting when shifting right/up or confusing horizontal and vertical directions.',
        correction:
          'Right adds to x, left subtracts from x; up adds to y, down subtracts from y.',
        generator: genL44A,
      },
      {
        id: 'L44-B',
        text: 'Translate polygon vertices consistently without rotation or resizing.',
        prerequisiteIds: ['L44-A'],
        wrongReasoning:
          'Translating only one vertex and leaving other vertices unshifted.',
        correction:
          'Apply the exact same (dx, dy) vector to every single vertex.',
        generator: genL44B,
      },
      {
        id: 'L44-C',
        text: 'Describe and reverse translations using arithmetic without a grid.',
        prerequisiteIds: ['L44-A'],
        wrongReasoning:
          'Applying the forward translation vector a second time instead of reversing it.',
        correction:
          'Subtract dx and dy from the final image coordinates to recover the start point.',
        generator: genL44C,
      },
    ],
    vocabulary: [
      {
        term: 'Translation',
        definition:
          'Sliding every point of a figure by the same horizontal and vertical distances.',
      },
      {
        term: 'Translation vector',
        definition: 'Pair of horizontal (dx) and vertical (dy) shifts.',
      },
      {
        term: 'Congruent',
        definition:
          'Identical in shape and side lengths after rigid transformation.',
      },
    ],
    manipulatives: [
      {
        kind: 'coordinates',
        id: 'l44-coord',
        label: 'Coordinate Translation Grid',
        instructions: 'Slide each vertex horizontally and vertically.',
        mode: 'explore',
        showAnswer: false,
        xMin: 0,
        xMax: 10,
        yMin: 0,
        yMax: 10,
        gridVisible: true,
        points: [{ id: 'A', point: { x: 2, y: 3 } }],
        mirror: null,
      },
    ],
    hookText:
      'Sliding sprites smoothly across a screen translates every corner by the exact same vector.',
    modelSummary:
      'Translation slides without flipping or rotating: add (dx, dy) to each vertex.',
    extensionNote:
      'Two vertices translated together keep their exact original distance and segment slope.',
  }),
];
