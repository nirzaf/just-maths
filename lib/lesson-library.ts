export type LessonStrand = 'Number' | 'Algebra' | 'Geometry' | 'Statistics';

export interface LessonSlide {
  eyebrow: string;
  title: string;
  explanation: string;
  spotlight: string;
  prompt?: string;
  answer?: string;
}

export interface LessonPracticeQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface LessonCatalogEntry {
  slug: string;
  title: string;
  subtitle: string;
  strand: LessonStrand;
  duration: string;
  kind: 'video' | 'interactive';
  curriculumRefs?: string[];
  keywords: string[];
  color: 'sky' | 'violet' | 'emerald' | 'amber' | 'rose' | 'teal';
  slides?: LessonSlide[];
  practice?: LessonPracticeQuestion[];
}

export const LESSON_CATALOG: LessonCatalogEntry[] = [
  {
    slug: 'place-value',
    title: 'Place value to millions',
    subtitle: 'Read, compare and round large numbers with confidence.',
    strand: 'Number',
    duration: '3 min',
    kind: 'video',
    curriculumRefs: ['N5.1B', 'N5.1C', 'N5.1D', 'N5.1F', 'N5.1G'],
    keywords: ['digits', 'millions', 'rounding', 'compare', 'order'],
    color: 'sky',
    slides: [
      {
        eyebrow: 'Start with the place',
        title: 'A digit gets its value from its place.',
        explanation:
          'Move one place left and the value becomes ten times greater. Move one place right and it becomes ten times smaller.',
        spotlight: '4,582,316',
      },
      {
        eyebrow: 'Read the number',
        title: 'Find the value of each digit.',
        explanation:
          'In 4,582,316, the 5 is in the hundred-thousands place, so its value is 500,000.',
        spotlight: '5 → 500,000',
      },
      {
        eyebrow: 'Round it',
        title: 'Look one place to the right.',
        explanation:
          'To round 4,582,316 to the nearest 10,000, check the thousands digit. It is 2, so the ten-thousands digit stays the same.',
        spotlight: '4,580,000',
      },
      {
        eyebrow: 'Your turn',
        title: 'Round 736,481 to the nearest 1,000.',
        explanation:
          'Check the hundreds digit. A 4 means keep the thousands digit and change the digits after it to zero.',
        spotlight: '736,481 → ?',
        prompt: 'What is 736,481 rounded to the nearest 1,000?',
        answer: '736,000. The hundreds digit is 4, so we round down.',
      },
      {
        eyebrow: 'Remember',
        title: 'Name the place, then use the digit.',
        explanation:
          'For rounding, find the place you are rounding to, check the digit immediately to its right, then keep or increase the target digit.',
        spotlight: '0–4: stay  ·  5–9: up',
      },
    ],
    practice: [
      {
        question: 'What is the value of the 7 in 374,521?',
        options: ['7,000', '70,000', '700,000'],
        correctAnswer: '70,000',
        explanation: 'The 7 is in the ten-thousands place.',
      },
      {
        question: 'Round 8,462 to the nearest 1,000.',
        options: ['8,000', '8,400', '9,000'],
        correctAnswer: '8,000',
        explanation: 'The hundreds digit is 4, so the thousands digit stays 8.',
      },
      {
        question: 'Which number is greatest?',
        options: ['604,210', '640,120', '604,201'],
        correctAnswer: '640,120',
        explanation: 'Compare the ten-thousands digits: 4 is greater than 0.',
      },
    ],
  },
  {
    slug: 'negative-numbers',
    title: 'Negative numbers',
    subtitle: 'Compare values below zero and follow number-line moves.',
    strand: 'Number',
    duration: '3 min',
    kind: 'video',
    curriculumRefs: ['N5.1H', 'N5.1I'],
    keywords: ['temperature', 'number line', 'compare', 'order'],
    color: 'violet',
    slides: [
      {
        eyebrow: 'Below zero',
        title: 'Negative numbers sit to the left of zero.',
        explanation:
          'On a number line, values get smaller as you travel left. That is why −8 is less than −3.',
        spotlight: '−8  <  −3  <  0',
      },
      {
        eyebrow: 'Compare',
        title: 'The number farther left is smaller.',
        explanation:
          'Think of a cold morning: −6°C is colder than −2°C because −6 is farther below zero.',
        spotlight: '−6°C < −2°C',
      },
      {
        eyebrow: 'Move on the line',
        title: 'Adding moves right; subtracting moves left.',
        explanation:
          'Start at −4. Add 7 by moving seven steps right to reach 3.',
        spotlight: '−4 + 7 = 3',
      },
      {
        eyebrow: 'Your turn',
        title: 'What is −2 − 5?',
        explanation:
          'Start at −2 and move five places left. Reveal the answer when you are ready.',
        spotlight: '−2 − 5 = ?',
        prompt: 'Where do you land after moving five places left from −2?',
        answer: '−7. Subtracting 5 moves five places to the left.',
      },
      {
        eyebrow: 'Remember',
        title: 'Use zero as your landmark.',
        explanation:
          'Sketch a number line if you feel unsure. Left means smaller; right means larger.',
        spotlight: 'left ← 0 → right',
      },
    ],
    practice: [
      {
        question: 'Which number is smaller?',
        options: ['−3', '−9', '0'],
        correctAnswer: '−9',
        explanation: '−9 is farther left on the number line.',
      },
      {
        question: 'What is −7 + 4?',
        options: ['−11', '−3', '3'],
        correctAnswer: '−3',
        explanation: 'Start at −7 and move four places right.',
      },
      {
        question: 'The temperature is 2°C. It drops by 6°C. What is it now?',
        options: ['−4°C', '4°C', '−8°C'],
        correctAnswer: '−4°C',
        explanation: 'Calculate 2 − 6 to get −4.',
      },
    ],
  },
  {
    slug: 'addition-subtraction',
    title: 'Written addition and subtraction',
    subtitle: 'Line up place values to keep every calculation organised.',
    strand: 'Number',
    duration: '3 min',
    kind: 'video',
    curriculumRefs: ['N5.2A', 'N5.2B'],
    keywords: ['column method', 'regrouping', 'carrying', 'exchange'],
    color: 'emerald',
    slides: [
      {
        eyebrow: 'Set it out',
        title: 'Keep matching place values in the same column.',
        explanation:
          'Write ones under ones, tens under tens and hundreds under hundreds. Decimal points line up too.',
        spotlight: '  3,748\n+ 2,586',
      },
      {
        eyebrow: 'Add',
        title: 'Work from the ones column first.',
        explanation:
          'Add each column. When a column totals ten or more, write the ones digit and regroup the tens.',
        spotlight: '3,748 + 2,586',
      },
      {
        eyebrow: 'Subtract',
        title: 'Exchange when the top digit is too small.',
        explanation:
          'Rename one ten as ten ones, or one hundred as ten tens, then subtract each column.',
        spotlight: '5,002 − 1,768',
      },
      {
        eyebrow: 'Your turn',
        title: 'Estimate first: 2,395 + 1,608.',
        explanation:
          'Round to nearby thousands to predict the size of the answer, then check the exact total.',
        spotlight: '2,395 + 1,608 = ?',
        prompt: 'What is the exact total?',
        answer:
          '4,003. A quick estimate is about 4,000, so the answer is sensible.',
      },
      {
        eyebrow: 'Remember',
        title: 'Estimate to check your answer.',
        explanation:
          'A close estimate helps catch missed regrouping, misaligned digits and calculation slips.',
        spotlight: 'Line up · Calculate · Check',
      },
    ],
    practice: [
      {
        question: 'What is 3,748 + 2,586?',
        options: ['6,234', '6,334', '6,434'],
        correctAnswer: '6,334',
        explanation:
          'Add each aligned column, regrouping when a total is ten or more.',
      },
      {
        question: 'What is 5,000 − 2,746?',
        options: ['2,254', '2,354', '3,254'],
        correctAnswer: '2,254',
        explanation:
          'Exchange across the zeroes, then subtract by place value.',
      },
      {
        question: 'What is 5.6 + 2.75?',
        options: ['7.81', '8.35', '8.31'],
        correctAnswer: '8.35',
        explanation: 'Line up the decimal points: 5.60 + 2.75 = 8.35.',
      },
    ],
  },
  {
    slug: 'fractions-decimals',
    title: 'Fractions and decimals',
    subtitle: 'Connect tenths and hundredths across two ways of writing.',
    strand: 'Number',
    duration: '3 min',
    kind: 'video',
    keywords: ['tenths', 'hundredths', 'equivalent', 'decimal'],
    color: 'amber',
    slides: [
      {
        eyebrow: 'One whole',
        title: 'A fraction describes equal parts of a whole.',
        explanation:
          'The denominator tells how many equal parts make the whole. The numerator tells how many parts we have.',
        spotlight: '3/10',
      },
      {
        eyebrow: 'Tenths',
        title: 'Ten tenths make one whole.',
        explanation:
          'Three tenths is written as 3/10 or 0.3. The 3 is in the tenths place.',
        spotlight: '3/10 = 0.3',
      },
      {
        eyebrow: 'Hundredths',
        title: 'One hundredth is one of 100 equal parts.',
        explanation: 'Twenty-five hundredths can be written as 25/100 or 0.25.',
        spotlight: '25/100 = 0.25',
      },
      {
        eyebrow: 'Your turn',
        title: 'Which decimal is equal to 7/10?',
        explanation:
          'Think about how many tenths you have and where tenths sit after the decimal point.',
        spotlight: '7/10 = ?',
        prompt: 'Write seven tenths as a decimal.',
        answer: '0.7. The 7 is in the tenths place.',
      },
      {
        eyebrow: 'Remember',
        title: 'Use a place-value chart to make the link.',
        explanation:
          'Tenths are the first place after the decimal point. Hundredths are the second place.',
        spotlight: 'ones · tenths · hundredths',
      },
    ],
    practice: [
      {
        question: 'Which decimal is equal to 5/10?',
        options: ['0.05', '0.5', '5.0'],
        correctAnswer: '0.5',
        explanation: 'Five tenths is written with 5 in the tenths place: 0.5.',
      },
      {
        question: 'Which fraction is equal to 0.25?',
        options: ['25/10', '25/100', '2/5'],
        correctAnswer: '25/100',
        explanation:
          'The 5 is in the hundredths place, so 0.25 is 25 hundredths.',
      },
      {
        question: 'What is 3/4 written as a decimal?',
        options: ['0.34', '0.75', '0.4'],
        correctAnswer: '0.75',
        explanation: 'Three quarters is equivalent to seventy-five hundredths.',
      },
    ],
  },
  {
    slug: 'multiplication-division',
    title: 'Multiplication and division',
    subtitle: 'Use place value and known facts to choose a reliable method.',
    strand: 'Number',
    duration: '3 min',
    kind: 'video',
    keywords: ['factors', 'multiples', 'long multiplication', 'division'],
    color: 'rose',
    slides: [
      {
        eyebrow: 'Use what you know',
        title: 'Break a number into easier parts.',
        explanation:
          'To multiply by 6, you can multiply by 5 and by 1, then combine the partial products.',
        spotlight: '23 × 6 = (20 × 6) + (3 × 6)',
      },
      {
        eyebrow: 'Multiply',
        title: 'Add the partial products.',
        explanation:
          '20 groups of 6 make 120. Three groups of 6 make 18. Together they make 138.',
        spotlight: '120 + 18 = 138',
      },
      {
        eyebrow: 'Divide',
        title: 'Division can undo multiplication.',
        explanation:
          'If 23 × 6 = 138, then 138 ÷ 6 = 23. Use the inverse fact to check.',
        spotlight: '138 ÷ 6 = 23',
      },
      {
        eyebrow: 'Your turn',
        title: 'Work out 32 × 4 by partitioning.',
        explanation:
          'Split 32 into 30 and 2, multiply both parts by 4, then add.',
        spotlight: '32 × 4 = ?',
        prompt: 'What is 30 × 4 plus 2 × 4?',
        answer: '128. Calculate 120 + 8.',
      },
      {
        eyebrow: 'Remember',
        title: 'Use an estimate to check the size.',
        explanation:
          'For 32 × 4, 30 × 4 is 120, so an answer near 120 makes sense.',
        spotlight: 'Partition · Multiply · Combine',
      },
    ],
    practice: [
      {
        question: 'What is 24 × 5?',
        options: ['100', '120', '125'],
        correctAnswer: '120',
        explanation: '20 × 5 = 100 and 4 × 5 = 20; together they make 120.',
      },
      {
        question: 'What is 144 ÷ 12?',
        options: ['11', '12', '14'],
        correctAnswer: '12',
        explanation: '12 × 12 = 144, so 144 ÷ 12 = 12.',
      },
      {
        question: 'What is 36 × 4?',
        options: ['124', '144', '164'],
        correctAnswer: '144',
        explanation: '30 × 4 = 120 and 6 × 4 = 24; 120 + 24 = 144.',
      },
    ],
  },
  {
    slug: 'sequences-and-rules',
    title: 'Sequences and number rules',
    subtitle: 'Spot the step, continue a pattern and describe its rule.',
    strand: 'Algebra',
    duration: '3 min',
    kind: 'video',
    keywords: ['pattern', 'term', 'rule', 'sequence'],
    color: 'violet',
    slides: [
      {
        eyebrow: 'Find the step',
        title: 'Compare neighbouring terms.',
        explanation:
          'Look at how the sequence changes each time. The same step is repeated.',
        spotlight: '4, 9, 14, 19, …',
      },
      {
        eyebrow: 'Describe the rule',
        title: 'This sequence increases by 5 each time.',
        explanation:
          'The difference between each pair of neighbouring terms is 5.',
        spotlight: '+5  +5  +5',
      },
      {
        eyebrow: 'Continue it',
        title: 'Add the same step to find the next term.',
        explanation: 'After 19, add 5 to get 24. Then add 5 again to get 29.',
        spotlight: '24, 29',
      },
      {
        eyebrow: 'Your turn',
        title: 'What comes next: 30, 27, 24, …?',
        explanation:
          'Work out the step between terms, then use the same step once more.',
        spotlight: '30, 27, 24, ?',
        prompt: 'What is the next term and the rule?',
        answer: '21. Subtract 3 each time.',
      },
      {
        eyebrow: 'Remember',
        title: 'Check the rule works every time.',
        explanation:
          'A sequence rule should explain the change between each pair of neighbouring terms.',
        spotlight: 'Compare · Describe · Continue',
      },
    ],
    practice: [
      {
        question: 'What are the next two terms: 6, 12, 18, 24, …?',
        options: ['28, 32', '30, 36', '29, 34'],
        correctAnswer: '30, 36',
        explanation: 'The sequence increases by 6 each time.',
      },
      {
        question: 'What is the next term: 42, 37, 32, …?',
        options: ['27', '28', '26'],
        correctAnswer: '27',
        explanation: 'Subtract 5 each time.',
      },
      {
        question: 'Which rule makes 3, 7, 11, 15?',
        options: [
          'Start at 3, add 4',
          'Start at 3, add 3',
          'Start at 7, add 4',
        ],
        correctAnswer: 'Start at 3, add 4',
        explanation:
          'Each term is 4 more than the previous one, starting from 3.',
      },
    ],
  },
  {
    slug: 'measure-and-time',
    title: 'Measure, convert and solve',
    subtitle: 'Choose units and convert measurements or times in context.',
    strand: 'Geometry',
    duration: '3 min',
    kind: 'video',
    curriculumRefs: ['G5.1B', 'G5.1C', 'G5.1D'],
    keywords: ['metric', 'length', 'mass', 'capacity', 'time'],
    color: 'teal',
    slides: [
      {
        eyebrow: 'Choose a unit',
        title: 'Match the unit to what you are measuring.',
        explanation:
          'Use millimetres or centimetres for small lengths, metres for room-sized lengths and kilometres for journeys.',
        spotlight: '1 m = 100 cm',
      },
      {
        eyebrow: 'Convert',
        title: 'Use the relationship between units.',
        explanation:
          'There are 1,000 metres in a kilometre. To convert kilometres to metres, multiply by 1,000.',
        spotlight: '2.4 km = 2,400 m',
      },
      {
        eyebrow: 'Read the time',
        title: 'Keep track of hours and minutes.',
        explanation:
          'A journey starts at 10:45 and lasts 35 minutes. Move 15 minutes to 11:00, then 20 more minutes.',
        spotlight: '10:45 + 35 min = 11:20',
      },
      {
        eyebrow: 'Your turn',
        title: 'How many centimetres are in 3.2 metres?',
        explanation:
          'There are 100 centimetres in one metre. Multiply 3.2 by 100.',
        spotlight: '3.2 m = ? cm',
        prompt: 'Convert 3.2 metres to centimetres.',
        answer: '320 cm. Multiply 3.2 by 100.',
      },
      {
        eyebrow: 'Remember',
        title: 'Write the unit with every answer.',
        explanation:
          'Check whether the question asks for length, mass, capacity or time, and include the matching unit.',
        spotlight: 'Estimate · Convert · Label',
      },
    ],
    practice: [
      {
        question: 'How many centimetres are in 5 metres?',
        options: ['50 cm', '500 cm', '5,000 cm'],
        correctAnswer: '500 cm',
        explanation: '1 metre is 100 centimetres, so 5 × 100 = 500.',
      },
      {
        question: 'How many grams are in 2 kilograms?',
        options: ['200 g', '2,000 g', '20,000 g'],
        correctAnswer: '2,000 g',
        explanation: '1 kilogram is 1,000 grams, so 2 kg is 2,000 g.',
      },
      {
        question:
          'A film starts at 13:50 and lasts 45 minutes. When does it end?',
        options: ['14:25', '14:35', '14:45'],
        correctAnswer: '14:35',
        explanation:
          '10 minutes takes you to 14:00, then 35 more minutes takes you to 14:35.',
      },
    ],
  },
  {
    slug: 'angles',
    title: 'Exploring angles',
    subtitle: 'Classify, measure and draw angles in the interactive lab.',
    strand: 'Geometry',
    duration: '6:30',
    kind: 'interactive',
    keywords: ['protractor', 'acute', 'obtuse', 'degrees', 'measure'],
    color: 'sky',
  },
  {
    slug: 'shapes-and-symmetry',
    title: 'Shapes and symmetry',
    subtitle: 'Explore triangles, 2-D and 3-D shapes, and symmetry.',
    strand: 'Geometry',
    duration: '3 min',
    kind: 'video',
    curriculumRefs: ['G5.2B', 'G5.2C', 'G5.2D', 'G5.2E', 'G5.2F', 'G5.2G'],
    keywords: ['triangles', 'quadrilaterals', 'nets', 'faces', 'vertices'],
    color: 'rose',
    slides: [
      {
        eyebrow: 'Sort the shapes',
        title: 'Use properties to describe a shape.',
        explanation:
          'Count sides and vertices, then notice parallel or equal sides and any right angles.',
        spotlight: '4 sides · 4 vertices',
      },
      {
        eyebrow: 'Triangles',
        title: 'Every triangle has three sides and three angles.',
        explanation:
          'Classify a triangle by its side lengths or by its angles. An equilateral triangle has three equal sides.',
        spotlight: '3 sides · 3 angles',
      },
      {
        eyebrow: 'Symmetry',
        title: 'A line of symmetry makes matching halves.',
        explanation:
          'Imagine folding the shape along the line. Both sides should fit exactly on top of each other.',
        spotlight: 'left half = right half',
      },
      {
        eyebrow: 'Your turn',
        title: 'How many lines of symmetry has a square?',
        explanation:
          'Check the vertical and horizontal folds, then the two diagonal folds.',
        spotlight: '□ → ?',
        prompt: 'How many fold lines match the two halves exactly?',
        answer:
          'Four lines of symmetry: two through the middle and two diagonals.',
      },
      {
        eyebrow: 'Remember',
        title: 'Name shapes from their properties.',
        explanation:
          'Properties give a precise description even when a shape is rotated or drawn in a different size.',
        spotlight: 'Sides · Angles · Symmetry',
      },
    ],
    practice: [
      {
        question: 'How many sides does a pentagon have?',
        options: ['4', '5', '6'],
        correctAnswer: '5',
        explanation: 'The prefix penta means five.',
      },
      {
        question:
          'How many lines of symmetry does a non-square rectangle have?',
        options: ['1', '2', '4'],
        correctAnswer: '2',
        explanation:
          'A rectangle folds onto itself through its middle horizontally and vertically.',
      },
      {
        question: 'How many flat faces does a cuboid have?',
        options: ['4', '6', '8'],
        correctAnswer: '6',
        explanation: 'A cuboid has six rectangular faces.',
      },
    ],
  },
  {
    slug: 'coordinates',
    title: 'Coordinates on a grid',
    subtitle: 'Read and plot ordered pairs across all four quadrants.',
    strand: 'Geometry',
    duration: '3 min',
    kind: 'video',
    curriculumRefs: ['G5.3A'],
    keywords: ['x-axis', 'y-axis', 'quadrants', 'ordered pair'],
    color: 'emerald',
    slides: [
      {
        eyebrow: 'Read a pair',
        title: 'Coordinates tell you where a point is.',
        explanation:
          'The first number tells how far across. The second tells how far up or down.',
        spotlight: '(x, y)',
      },
      {
        eyebrow: 'Start at the origin',
        title: 'Move across first, then up or down.',
        explanation:
          'For (3, 2), move 3 along the x direction and then 2 along the y direction.',
        spotlight: '(0, 0) → (3, 2)',
      },
      {
        eyebrow: 'Four quadrants',
        title: 'Negative coordinates move left or down.',
        explanation:
          'A negative x-coordinate is left of the vertical axis. A negative y-coordinate is below the horizontal axis.',
        spotlight: 'left ← x → right\nup ↑ y ↓ down',
      },
      {
        eyebrow: 'Your turn',
        title: 'Where is the point (−2, 3)?',
        explanation: 'From the origin, move two units left and three units up.',
        spotlight: '(−2, 3)',
        prompt: 'Which quadrant contains (−2, 3)?',
        answer: 'Quadrant II: x is negative and y is positive.',
      },
      {
        eyebrow: 'Remember',
        title: 'Read coordinates in the same order.',
        explanation:
          'Always read x first and y second. The axes help you keep the directions straight.',
        spotlight: '(across, up/down)',
      },
    ],
    practice: [
      {
        question: 'Which quadrant contains the point (4, −2)?',
        options: ['Quadrant I', 'Quadrant III', 'Quadrant IV'],
        correctAnswer: 'Quadrant IV',
        explanation:
          'The x-coordinate is positive and the y-coordinate is negative.',
      },
      {
        question: 'Which coordinate is read first in an ordered pair?',
        options: ['x', 'y', 'Either one'],
        correctAnswer: 'x',
        explanation: 'Read x first, then y: across before up or down.',
      },
      {
        question: 'Which quadrant contains (−3, 5)?',
        options: ['Quadrant II', 'Quadrant III', 'Quadrant IV'],
        correctAnswer: 'Quadrant II',
        explanation:
          'Negative x and positive y places the point in Quadrant II.',
      },
    ],
  },
  {
    slug: 'data-and-graphs',
    title: 'Data and graphs',
    subtitle: 'Choose a clear display and explain what the data shows.',
    strand: 'Statistics',
    duration: '3 min',
    kind: 'video',
    curriculumRefs: ['S5.1A', 'S5.1B', 'S5.1C'],
    keywords: ['tables', 'bar chart', 'line graph', 'interpret'],
    color: 'amber',
    slides: [
      {
        eyebrow: 'Organise',
        title: 'A table helps you keep a count.',
        explanation:
          'Give each category a row and record the frequency, or number of times, it appears.',
        spotlight: 'Category  |  Count',
      },
      {
        eyebrow: 'Choose a display',
        title: 'Use a chart that suits the question.',
        explanation:
          'A bar chart compares categories. A line graph can show how a value changes over time.',
        spotlight: 'categories → bars\ntime → line',
      },
      {
        eyebrow: 'Read carefully',
        title: 'Check the scale before comparing bars.',
        explanation:
          'Read the axis labels and intervals. Then compare the values using the same scale.',
        spotlight: 'Title · Labels · Scale',
      },
      {
        eyebrow: 'Your turn',
        title: 'A bar chart shows 12 readers and 8 swimmers.',
        explanation:
          'Compare the two counts to find how many more readers there are than swimmers.',
        spotlight: '12 − 8 = ?',
        prompt: 'How many more students chose reading?',
        answer: '4 more students. Subtract 8 from 12.',
      },
      {
        eyebrow: 'Remember',
        title: 'Use evidence from the data in your answer.',
        explanation:
          'State the values you compared and include units or category names where they help explain the result.',
        spotlight: 'Read · Compare · Explain',
      },
    ],
    practice: [
      {
        question:
          'A chart shows 15 readers and 9 swimmers. How many more chose reading?',
        options: ['5', '6', '24'],
        correctAnswer: '6',
        explanation: 'Subtract the smaller count: 15 − 9 = 6.',
      },
      {
        question: 'Which display is useful for comparing categories?',
        options: ['Bar chart', 'Number line', 'Timetable'],
        correctAnswer: 'Bar chart',
        explanation: 'Bars make it easy to compare values across categories.',
      },
      {
        question: 'Which graph can show how a temperature changes over a day?',
        options: ['Line graph', 'Pictogram only', 'Shape diagram'],
        correctAnswer: 'Line graph',
        explanation: 'A line graph can show how a value changes over time.',
      },
    ],
  },
  {
    slug: 'percentages-and-proportion',
    title: 'Percentages and proportion',
    subtitle: 'Connect percentages to fractions and scale simple quantities.',
    strand: 'Number',
    duration: '3 min',
    kind: 'video',
    keywords: ['percent', 'ratio', 'proportion', 'equivalent'],
    color: 'amber',
    slides: [
      {
        eyebrow: 'Out of one hundred',
        title: 'Percent means “out of 100”.',
        explanation:
          'A percentage is another way to describe a part of a whole. One half is the same as 50 out of 100.',
        spotlight: '1/2 = 50/100 = 50%',
      },
      {
        eyebrow: 'Find a simple percent',
        title: 'Use familiar fractions to find 50% and 25%.',
        explanation:
          '50% means one half. 25% means one quarter. Halving or quartering can make these percentages easier to find.',
        spotlight: '50% = 1/2\n25% = 1/4',
      },
      {
        eyebrow: 'Keep a ratio equal',
        title: 'Scale every part by the same amount.',
        explanation:
          'If a drink uses 2 cups of water for each cup of juice, doubling the recipe gives 4 cups of water for 2 cups of juice.',
        spotlight: '2 : 1  →  4 : 2',
      },
      {
        eyebrow: 'Your turn',
        title: 'What is 25% of 40?',
        explanation: '25% is one quarter. Divide 40 into four equal groups.',
        spotlight: '40 ÷ 4 = ?',
        prompt: 'Find one quarter of 40.',
        answer: '10. So 25% of 40 is 10.',
      },
      {
        eyebrow: 'Remember',
        title: 'Use an equivalent fraction to help.',
        explanation:
          'For common percentages, connect the percentage to a familiar fraction before calculating.',
        spotlight: '50% → half · 25% → quarter',
      },
    ],
    practice: [
      {
        question: 'What is 50% of 80?',
        options: ['20', '40', '50'],
        correctAnswer: '40',
        explanation: '50% is one half, and half of 80 is 40.',
      },
      {
        question: 'What is 10% of 90?',
        options: ['9', '10', '19'],
        correctAnswer: '9',
        explanation: '10% is one tenth, and one tenth of 90 is 9.',
      },
      {
        question:
          'A recipe ratio is 2 cups of water to 1 cup of juice. How much water for 2 cups of juice?',
        options: ['2 cups', '3 cups', '4 cups'],
        correctAnswer: '4 cups',
        explanation: 'Double both parts of the ratio: 2:1 becomes 4:2.',
      },
    ],
  },
  {
    slug: 'perimeter-and-area',
    title: 'Perimeter and area',
    subtitle: 'Measure the distance around a shape and the space inside it.',
    strand: 'Geometry',
    duration: '3 min',
    kind: 'video',
    curriculumRefs: ['G5.1H', 'G5.1I'],
    keywords: ['rectangle', 'square', 'boundary', 'surface', 'units'],
    color: 'teal',
    slides: [
      {
        eyebrow: 'Around the edge',
        title: 'Perimeter measures the boundary of a shape.',
        explanation:
          'Add the lengths of all the sides. Perimeter is measured in units such as centimetres or metres.',
        spotlight: 'Perimeter = distance around',
      },
      {
        eyebrow: 'Inside the shape',
        title: 'Area measures the surface covered.',
        explanation:
          'For a rectangle, multiply its length by its width. Area uses square units.',
        spotlight: 'Area = length × width',
      },
      {
        eyebrow: 'Try a rectangle',
        title: 'Use both measurements carefully.',
        explanation:
          'A rectangle that is 8 cm long and 3 cm wide has area 24 square centimetres and perimeter 22 centimetres.',
        spotlight: 'A = 8 × 3 = 24 cm²\nP = 8 + 3 + 8 + 3 = 22 cm',
      },
      {
        eyebrow: 'Your turn',
        title: 'What is the area of a 6 cm by 4 cm rectangle?',
        explanation:
          'Multiply the length by the width. Remember to use square units for area.',
        spotlight: '6 × 4 = ?',
        prompt: 'What is its area?',
        answer: '24 cm². Area is length multiplied by width.',
      },
      {
        eyebrow: 'Remember',
        title: 'Perimeter and area answer different questions.',
        explanation:
          'Perimeter goes around the edge. Area covers the inside. Include the correct units in your answer.',
        spotlight: 'Around: cm  ·  Inside: cm²',
      },
    ],
    practice: [
      {
        question: 'A rectangle is 8 cm by 3 cm. What is its perimeter?',
        options: ['11 cm', '22 cm', '24 cm'],
        correctAnswer: '22 cm',
        explanation: 'Add every side: 8 + 3 + 8 + 3 = 22 cm.',
      },
      {
        question: 'What is the area of a square with sides of 5 cm?',
        options: ['10 cm²', '20 cm²', '25 cm²'],
        correctAnswer: '25 cm²',
        explanation: 'Area is 5 × 5 = 25 square centimetres.',
      },
      {
        question: 'Which unit is suitable for the area of a book cover?',
        options: ['cm', 'cm²', 'cm³'],
        correctAnswer: 'cm²',
        explanation: 'Area is measured in square units, such as cm².',
      },
    ],
  },
];

export const LESSON_STRANDS: Array<'All' | LessonStrand> = [
  'All',
  'Number',
  'Algebra',
  'Geometry',
  'Statistics',
];
