import type { PracticeQuestion } from './viewer';

export type Response =
  | string
  | boolean
  | readonly string[]
  | Readonly<Record<string, string>>
  | undefined;
export type Outcome = 'correct' | 'incorrect' | 'incomplete';

function normalise(value: string, fold: boolean) {
  return fold
    ? value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-GB')
    : value.trim();
}

export function scorePractice(
  question: PracticeQuestion,
  answer: Response,
): Outcome {
  let correct: boolean;
  switch (question.kind) {
    case 'multiple_choice':
      if (
        typeof answer !== 'string' ||
        !question.options.some(({ id }) => id === answer)
      )
        return 'incomplete';
      correct = question.answerId === answer;
      break;
    case 'true_false':
      if (typeof answer !== 'boolean') return 'incomplete';
      correct = answer === question.answer;
      break;
    case 'fill_blank': {
      if (typeof answer !== 'string' || !answer.trim()) return 'incomplete';
      const fold = question.comparison === 'case_insensitive_text';
      correct = question.acceptedAnswers.some(
        (item) => normalise(item, fold) === normalise(answer, fold),
      );
      break;
    }
    case 'matching': {
      if (!answer || typeof answer !== 'object' || Array.isArray(answer))
        return 'incomplete';
      const values = Object.entries(answer);
      if (
        values.length !== question.left.length ||
        !values.every(
          ([left, right]) =>
            question.left.some(({ id }) => id === left) &&
            question.right.some(({ id }) => id === right),
        ) ||
        new Set(values.map(([, right]) => right)).size !== question.right.length
      )
        return 'incomplete';
      const pairs = new Map(values);
      correct = question.answer.every(
        ({ leftId, rightId }) => pairs.get(leftId) === rightId,
      );
      break;
    }
    case 'ordering':
      if (
        !Array.isArray(answer) ||
        answer.length !== question.items.length ||
        new Set(answer).size !== answer.length ||
        !answer.every((id) => question.items.some((item) => item.id === id))
      )
        return 'incomplete';
      correct = question.answerIds.every((id, index) => answer[index] === id);
      break;
  }
  return correct ? 'correct' : 'incorrect';
}

export function initialOrder(
  question: Extract<PracticeQuestion, { kind: 'ordering' }>,
): string[] {
  const items = question.items.map(({ id }) => id);
  if (items.every((id, index) => id === question.answerIds[index])) {
    return [...items.slice(1), items[0]];
  }
  return items;
}
