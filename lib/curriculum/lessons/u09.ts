import type { LessonDefinition } from '../types';
import { buildStandardLesson } from '../lesson-builder';
import {
  genL27A,
  genL27B,
  genL27C,
  genL28A,
  genL28B,
  genL28C,
  genL29A,
  genL29B,
  genL29C,
  genL30A,
  genL30B,
  genL30C,
} from '../../practice/generators/u09';

export const lessons: readonly LessonDefinition[] = [
  buildStandardLesson({
    id: 'L27',
    objectives: [
      {
        id: 'L27-A',
        text: 'Convert between mm, cm, m, and km whole-number metric lengths.',
        prerequisiteIds: ['L13-A'],
        wrongReasoning:
          'Dividing instead of multiplying when moving to a smaller unit (2 m written as 0.02 cm).',
        correction:
          'Smaller units need more of them: multiply when converting to smaller units, divide for larger units.',
        generator: genL27A,
      },
      {
        id: 'L27-B',
        text: 'Convert decimal metric lengths using place-value scaling.',
        prerequisiteIds: ['L27-A', 'L13-B'],
        wrongReasoning:
          'Miscounting zeros between m->cm (×100) and km->m (×1,000).',
        correction:
          'Centi- = hundredth (100 cm = 1 m); kilo- = thousand (1,000 m = 1 km).',
        generator: genL27B,
      },
      {
        id: 'L27-C',
        text: 'Compare lengths given in mixed metric units.',
        prerequisiteIds: ['L27-A'],
        wrongReasoning:
          'Comparing raw numbers without converting to the same unit first.',
        correction:
          'Always convert both lengths into identical units before comparing with <, =, >.',
        generator: genL27C,
      },
    ],
    vocabulary: [
      { term: 'Millimetre / Centimetre', definition: '1 cm = 10 mm.' },
      { term: 'Metre', definition: '1 m = 100 cm = 1,000 mm.' },
      { term: 'Kilometre', definition: '1 km = 1,000 m.' },
    ],
    manipulatives: [
      {
        kind: 'measurement',
        id: 'l27-ms',
        label: 'Metric Ruler Scale',
        instructions: 'Compare mm, cm, and m intervals.',
        mode: 'explore',
        showAnswer: false,
        instrument: 'ruler',
        min: { n: 0, d: 1 },
        max: { n: 20, d: 1 },
        step: { n: 2, d: 1 },
        start: { n: 0, d: 1 },
        value: { n: 12, d: 1 },
        unit: 'cm',
      },
    ],
    hookText:
      'From millimetres on a ruler to kilometres on highway signs, metric prefixes follow clean powers of ten.',
    modelSummary:
      'Smaller units produce larger numbers (multiply); larger units produce smaller numbers (divide).',
    extensionNote:
      'Notice how prefix milli- means 1/1,000, centi- means 1/100, and kilo- means ×1,000.',
  }),
  buildStandardLesson({
    id: 'L28',
    objectives: [
      {
        id: 'L28-A',
        text: 'Convert between kg and g, and between l and ml, including decimal fractions.',
        prerequisiteIds: ['L13-B', 'L27-A'],
        wrongReasoning:
          'Using factor 100 instead of 1,000 for kilograms or litres.',
        correction: 'Both 1 kg = 1,000 g and 1 l = 1,000 ml use factor 1,000.',
        generator: genL28A,
      },
      {
        id: 'L28-B',
        text: 'Convert grams to kilograms and millilitres to litres cleanly.',
        prerequisiteIds: ['L28-A'],
        wrongReasoning: 'Writing 250 g as 2.5 kg instead of 0.25 kg.',
        correction: 'Divide grams by 1,000: 250 ÷ 1,000 = 0.25 kg.',
        generator: genL28B,
      },
      {
        id: 'L28-C',
        text: 'Solve total capacity and mass word problems requiring unit conversion.',
        prerequisiteIds: ['L28-A', 'L28-B'],
        wrongReasoning: 'Reporting ml total when the question asks for litres.',
        correction:
          'Multiply first, then divide by 1,000 to convert ml into litres.',
        generator: genL28C,
      },
    ],
    vocabulary: [
      {
        term: 'Mass (g, kg)',
        definition: 'Amount of matter measured on scales (1 kg = 1,000 g).',
      },
      {
        term: 'Capacity (ml, l)',
        definition: 'Maximum liquid volume a container holds (1 l = 1,000 ml).',
      },
      {
        term: 'Scale interval',
        definition: 'Value represented between adjacent tick marks on a dial.',
      },
    ],
    manipulatives: [
      {
        kind: 'measurement',
        id: 'l28-ms',
        label: 'Capacity Jug & Mass Dial',
        instructions: 'Read marked and unmarked intervals between 0 and 4.',
        mode: 'explore',
        showAnswer: false,
        instrument: 'vessel',
        min: { n: 0, d: 1 },
        max: { n: 4, d: 1 },
        step: { n: 1, d: 2 },
        start: { n: 0, d: 1 },
        value: { n: 3, d: 2 },
        unit: 'l',
      },
    ],
    hookText:
      'Recipes and science flasks combine grams, kilograms, millilitres, and litres constantly.',
    modelSummary: 'Kilo- and milli- both pivot around 1,000.',
    extensionNote:
      'Read dial intervals carefully by dividing the main gap by the number of equal spaces.',
  }),
  buildStandardLesson({
    id: 'L29',
    objectives: [
      {
        id: 'L29-A',
        text: 'Use the approximate equivalence 5 miles ≈ 8 km to convert distances.',
        prerequisiteIds: ['L27-A', 'L20-A'],
        wrongReasoning:
          'Swapping 5 and 8, making miles appear longer in smaller numbers than km.',
        correction:
          'A mile is longer than a kilometre: 5 miles is roughly 8 km (more km than miles).',
        generator: genL29A,
      },
      {
        id: 'L29-B',
        text: 'Convert using approximate mass (1 lb ≈ 450 g) and capacity (1 UK pint ≈ 568 ml) equivalences.',
        prerequisiteIds: ['L28-A'],
        wrongReasoning:
          'Treating approximate imperial conversions as exact metric powers of ten.',
        correction: 'Apply the stated conversion factor explicitly.',
        generator: genL29B,
      },
      {
        id: 'L29-C',
        text: 'Convert between inches and feet (1 ft = 12 in).',
        prerequisiteIds: ['L14-A'],
        wrongReasoning: 'Using 10 instead of 12 inches per foot.',
        correction: 'Imperial feet group 12 inches per foot.',
        generator: genL29C,
      },
    ],
    vocabulary: [
      {
        term: 'Imperial units',
        definition:
          'Traditional measures such as inches, feet, miles, pounds, and UK pints.',
      },
      {
        term: 'Approximate (≈)',
        definition:
          'Close enough for practical estimation without exact equality.',
      },
      {
        term: 'Supplied factor',
        definition: 'Explicit conversion ratio stated in a problem.',
      },
    ],
    manipulatives: [
      {
        kind: 'number-line',
        id: 'l29-nl',
        label: 'Miles vs Kilometres Scale',
        instructions: 'Notice every 5 miles aligns approximately with 8 km.',
        mode: 'explore',
        showAnswer: false,
        min: { n: 0, d: 1 },
        max: { n: 40, d: 1 },
        step: { n: 8, d: 1 },
        points: [{ id: 'km', value: { n: 16, d: 1 }, label: '16 km ≈ 10 mi' }],
      },
    ],
    hookText:
      'Road signs, recipes, and sports rules often bridge imperial miles, pints, or pounds with metric units.',
    modelSummary:
      'Check whether the unit gets larger or smaller, then multiply or divide by the conversion factor.',
    extensionNote:
      'Notice 1 UK pint (568 ml) is just over half a litre (500 ml).',
  }),
  buildStandardLesson({
    id: 'L30',
    objectives: [
      {
        id: 'L30-A',
        text: 'Calculate Qatari riyal (QAR) multi-item bills accurately with decimals.',
        prerequisiteIds: ['L24-A', 'L14-A'],
        wrongReasoning:
          'Forgetting to multiply price by quantity for repeated items.',
        correction:
          'Compute quantity × unit price for every line item before adding.',
        generator: genL30A,
      },
      {
        id: 'L30-B',
        text: 'Calculate exact change in QAR from notes and coins.',
        prerequisiteIds: ['L30-A', 'L24-A'],
        wrongReasoning:
          'Subtracting note minus item upside down or misaligning halalas.',
        correction:
          'Align decimal points (e.g. 50.00 − total) or count up cleanly to the tendered note.',
        generator: genL30B,
      },
      {
        id: 'L30-C',
        text: 'Verify money calculations by estimating and checking units in QAR.',
        prerequisiteIds: ['L30-A'],
        wrongReasoning:
          'Misreading decimal dirhams vs halalas (1 QAR = 100 dirhams/halalas).',
        correction:
          'Write every money sum to two decimal places when checking change.',
        generator: genL30C,
      },
    ],
    vocabulary: [
      {
        term: 'Qatari Riyal (QAR)',
        definition: 'Currency with 1 QAR = 100 minor units (halalas/dirhams).',
      },
      {
        term: 'Tendered amount',
        definition: 'Money handed over at checkout before receiving change.',
      },
      { term: 'Change', definition: 'Amount returned: tendered − total bill.' },
    ],
    manipulatives: [
      {
        kind: 'money',
        id: 'l30-mon',
        label: 'QAR Checkout Model',
        instructions: 'Verify item totals and exact QAR change.',
        mode: 'explore',
        showAnswer: false,
        currency: 'QAR',
        pricesMinor: [1250, 850],
        quantities: [2, 1],
        tenderMinor: 5000,
      },
    ],
    hookText:
      'Smart shopping in QAR means checking itemised bills and change quickly at the till.',
    modelSummary:
      'Sum price × quantity first; subtract from tendered QAR keeping two decimal places.',
    extensionNote:
      'Counting up from the bill total to QAR 50 or QAR 100 makes mental change lightning-fast!',
  }),
];
