import {
  asObject,
  asset,
  child,
  choice,
  decodeObject,
  fail,
  id,
  list,
  maybe,
  text,
  unique,
  whole,
  type Cursor,
} from './validation';

const short = text(160);
const copy = text(2_000);
const version = whole(1, 1_000_000);
const millis = whole(0, 86_400_000);
const order = whole(0, 100_000);
const ids = (min = 0) => unique(id, (value) => value, min);
const keyed = <T extends { id: string }>(
  decoder: (cursor: Cursor) => T,
  min = 0,
) => unique(decoder, (value) => value.id, min);

const cueDecoder = decodeObject({ startMs: millis, endMs: millis, text: copy });
function timedCues<T extends { startMs: number; endMs: number }>(
  decode: (cursor: Cursor) => T,
) {
  return (cursor: Cursor) => {
    const cues = list(decode, 1)(cursor);
    let previousEnd = 0;
    cues.forEach((cue, index) => {
      if (cue.startMs < previousEnd || cue.endMs <= cue.startMs) {
        fail(
          child(cursor, index, cue),
          'cue times must be increasing and non-overlapping',
        );
      }
      previousEnd = cue.endMs;
    });
    return cues;
  };
}

const videoSource = {
  recorded: decodeObject({
    kind: choice('recorded'),
    src: asset('mp4', 'webm'),
  }),
  placeholder: decodeObject({
    kind: choice('placeholder'),
    label: short,
    src: maybe(asset('mp4', 'webm')),
  }),
};

function tagged<const M extends Record<string, (cursor: Cursor) => unknown>>(
  key: string,
  options: M,
) {
  return (cursor: Cursor): ReturnType<M[keyof M]> => {
    const value = asObject(cursor)[key];
    if (typeof value !== 'string' || !Object.hasOwn(options, value)) {
      return fail(
        child(cursor, key, value),
        `expected one of ${Object.keys(options).join(', ')}`,
      );
    }
    return options[value](cursor) as ReturnType<M[keyof M]>;
  };
}

const commonQuestion = {
  id,
  prompt: copy,
  hint: copy,
  workedSolution: copy,
  correctFeedback: copy,
};
const option = decodeObject({ id, label: short });
const matchingPair = decodeObject({ leftId: id, rightId: id });

const questionDecoders = {
  multiple_choice: decodeObject({
    ...commonQuestion,
    kind: choice('multiple_choice'),
    options: keyed(option, 2),
    answerId: id,
  }),
  true_false: decodeObject({
    ...commonQuestion,
    kind: choice('true_false'),
    answer: choice(true, false),
  }),
  fill_blank: decodeObject({
    ...commonQuestion,
    kind: choice('fill_blank'),
    acceptedAnswers: unique(
      short,
      (value) => value.toLocaleLowerCase('en-GB').replace(/\s+/g, ' '),
      1,
    ),
    comparison: choice('case_insensitive_text', 'exact_text'),
  }),
  matching: decodeObject({
    ...commonQuestion,
    kind: choice('matching'),
    left: keyed(option, 2),
    right: keyed(option, 2),
    answer: list(matchingPair, 2),
  }),
  ordering: decodeObject({
    ...commonQuestion,
    kind: choice('ordering'),
    items: keyed(option, 2),
    answerIds: ids(2),
  }),
};

const readQuestion = tagged('kind', questionDecoders);
function question(cursor: Cursor) {
  const q = readQuestion(cursor);
  if (
    q.kind === 'multiple_choice' &&
    !q.options.some(({ id }) => id === q.answerId)
  ) {
    fail(child(cursor, 'answerId', q.answerId), 'must reference an option ID');
  }
  if (q.kind === 'ordering') {
    const options = new Set(q.items.map(({ id }) => id));
    if (
      q.answerIds.length !== options.size ||
      q.answerIds.some((v) => !options.has(v))
    ) {
      fail(
        child(cursor, 'answerIds', q.answerIds),
        'must list every item ID exactly once',
      );
    }
  }
  if (q.kind === 'matching') {
    const left = new Set(q.left.map(({ id }) => id));
    const right = new Set(q.right.map(({ id }) => id));
    for (const [index, pair] of q.answer.entries()) {
      if (!left.delete(pair.leftId) || !right.delete(pair.rightId)) {
        fail(
          child(child(cursor, 'answer', q.answer), index, pair),
          'must pair each valid left ID and right ID once',
        );
      }
    }
    if (left.size || right.size)
      fail(
        child(cursor, 'answer', q.answer),
        'must pair every left and right item',
      );
  }
  return q;
}

const heading = { id, title: short };
export const blockDecoders = {
  video: decodeObject({
    ...heading,
    kind: choice('video'),
    source: tagged('kind', videoSource),
    captionTrack: asset('vtt'),
    transcript: timedCues(cueDecoder),
    poster: maybe(asset('jpg', 'png', 'webp')),
  }),
  text: decodeObject({
    ...heading,
    kind: choice('text'),
    paragraphs: list(copy, 1),
  }),
  callout: decodeObject({
    ...heading,
    kind: choice('callout'),
    tone: choice('remember', 'tip', 'watch_out'),
    text: copy,
  }),
  worked_example: decodeObject({
    ...heading,
    kind: choice('worked_example'),
    prompt: copy,
    steps: keyed(decodeObject({ id, title: short, explanation: copy }), 1),
  }),
  vocabulary: decodeObject({
    ...heading,
    kind: choice('vocabulary'),
    terms: keyed(
      decodeObject({
        id,
        term: short,
        definition: short,
        pronunciation: maybe(short),
      }),
      1,
    ),
  }),
  practice: decodeObject({
    ...heading,
    kind: choice('practice'),
    questions: keyed(question, 1),
  }),
};

const alignmentRef = decodeObject({
  objectiveCode: short,
  sourceEdition: short,
  sourceLocator: short,
});
const audioSection = decodeObject({
  id,
  textBlockId: id,
  startMs: millis,
  endMs: millis,
  text: copy,
});

const lesson = decodeObject({
  id,
  title: short,
  order,
  contentVersion: version,
  assessmentVersion: version,
  mapping: choice('needs_review', 'verified'),
  curriculumRef: maybe(alignmentRef),
  objectives: keyed(decodeObject({ id, text: short }), 1),
  narration: decodeObject({
    language: choice('en-GB'),
    recordedAudio: maybe(asset('m4a', 'mp3', 'ogg', 'wav')),
    sections: timedCues(audioSection),
  }),
  blocks: keyed(tagged('kind', blockDecoders), 1),
  requiredChecks: ids(1),
});

function validateLesson(cursor: Cursor) {
  const value = lesson(cursor);
  if (value.mapping === 'verified' && !value.curriculumRef) {
    fail(
      child(cursor, 'curriculumRef', undefined),
      'a verified mapping requires an objective code, edition, and source locator',
    );
  }
  const refs = new Set(
    value.blocks
      .filter((b) =>
        ['text', 'callout', 'worked_example', 'vocabulary'].includes(b.kind),
      )
      .map((b) => b.id),
  );
  const sectionIds = new Set<string>();
  for (const [index, section] of value.narration.sections.entries()) {
    const sectionCursor = child(
      child(
        child(cursor, 'narration', value.narration),
        'sections',
        value.narration.sections,
      ),
      index,
      section,
    );
    if (sectionIds.has(section.id))
      fail(
        child(sectionCursor, 'id', section.id),
        'duplicate narration section ID',
      );
    sectionIds.add(section.id);
    if (!refs.has(section.textBlockId)) {
      fail(
        child(sectionCursor, 'textBlockId', section.textBlockId),
        'must reference a readable block in this lesson',
      );
    }
  }
  for (const kind of Object.keys(blockDecoders)) {
    if (!value.blocks.some((block) => block.kind === kind))
      fail(
        child(cursor, 'blocks', value.blocks),
        `missing required "${kind}" block`,
      );
  }
  const questions = new Set<string>();
  value.blocks.forEach((block, bi) => {
    if (block.kind !== 'practice') return;
    block.questions.forEach((q, qi) => {
      if (questions.has(q.id)) {
        fail(
          child(
            child(
              child(child(cursor, 'blocks', value.blocks), bi, block),
              'questions',
              block.questions,
            ),
            qi,
            q,
          ),
          `question ID "${q.id}" is already used in this lesson`,
        );
      }
      questions.add(q.id);
    });
  });
  for (const [index, check] of value.requiredChecks.entries()) {
    if (!questions.has(check))
      fail(
        child(
          child(cursor, 'requiredChecks', value.requiredChecks),
          index,
          check,
        ),
        'must reference a practice question ID in this lesson',
      );
  }
  return value;
}

const unit = decodeObject({
  id,
  title: short,
  order,
  lessons: keyed(validateLesson),
});

export const yearDecoder = decodeObject({
  schemaVersion: choice(1),
  kind: choice('year'),
  id,
  title: short,
  order,
});
export const subjectDecoder = decodeObject({
  schemaVersion: choice(1),
  kind: choice('subject'),
  id,
  yearId: id,
  title: short,
  order,
  accent: choice('prussian', 'cinnabar', 'orange', 'maize', 'bone', 'slate'),
  icon: choice('calculator', 'flask', 'book', 'computer', 'globe', 'sparkles'),
  status: choice('planned', 'available'),
  units: keyed(unit),
});
export const parseContentDocument = tagged('kind', {
  year: yearDecoder,
  subject: subjectDecoder,
});

export type Year = ReturnType<typeof yearDecoder>;
export type Subject = ReturnType<typeof subjectDecoder>;
export type Unit = ReturnType<typeof unit>;
export type Lesson = ReturnType<typeof validateLesson>;
export type LessonBlock = Lesson['blocks'][number];
export type PracticeQuestion = ReturnType<typeof question>;
