import { useId, useState } from 'react';
import type { QuestionProgress } from '@/lib/iprimary/catalogue';
import {
  initialOrder,
  scorePractice,
  type Response,
} from '@/lib/iprimary/scoring';
import type { PracticeBlock, PracticeQuestion } from '@/lib/iprimary/viewer';
import { LearningButton, LearningCard } from './primitives';
import './practise.css';

type OptionQuestion = Extract<
  PracticeQuestion,
  { kind: 'multiple_choice' | 'true_false' }
>;

function ChoiceInput({
  question,
  choose,
}: {
  question: OptionQuestion;
  choose: (value: Response) => void;
}) {
  const name = useId();
  const options =
    question.kind === 'multiple_choice'
      ? question.options.map(({ id, label }) => ({ id, label, value: id }))
      : [
          { id: 'yes', label: 'True', value: true },
          { id: 'no', label: 'False', value: false },
        ];
  return (
    <div className="ls-practice-options">
      {options.map(({ id, label, value }) => (
        <label key={id} className="ls-practice-choice">
          <input
            type="radio"
            name={name}
            value={id}
            onChange={() => choose(value)}
          />
          {label}
        </label>
      ))}
    </div>
  );
}

type MatchingQuestion = Extract<PracticeQuestion, { kind: 'matching' }>;

function MatchingInput({
  question,
  choose,
}: {
  question: MatchingQuestion;
  choose: (value: Response) => void;
}) {
  const [pairs, setPairs] = useState<Record<string, string>>({});
  return (
    <div className="ls-practice-options">
      <p>Choose one match for each item. Use each answer once.</p>
      {question.left.map((left) => (
        <label key={left.id} className="ls-match-field">
          <span>{left.label}</span>
          <select
            value={Object.hasOwn(pairs, left.id) ? pairs[left.id] : ''}
            onChange={(event) => {
              const next = { ...pairs, [left.id]: event.currentTarget.value };
              setPairs(next);
              choose(next);
            }}
          >
            <option value="">Choose a match</option>
            {question.right.map((right) => (
              <option key={right.id} value={right.id}>
                {right.label}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
}

type OrderingQuestion = Extract<PracticeQuestion, { kind: 'ordering' }>;

function OrderingInput({
  question,
  choose,
}: {
  question: OrderingQuestion;
  choose: (value: Response) => void;
}) {
  const [ids, setIds] = useState(() => initialOrder(question));
  const [announcement, setAnnouncement] = useState('');
  function move(index: number, offset: number, label: string) {
    if (index + offset < 0 || index + offset >= ids.length) return;
    const next = [...ids];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    setIds(next);
    choose(next);
    setAnnouncement(
      `${label} moved to position ${index + offset + 1} of ${ids.length}.`,
    );
  }
  return (
    <>
      <p>Use Move up and Move down to put the items in order.</p>
      <ol className="ls-practice-order">
        {ids.map((id, index) => {
          const item = question.items.find((entry) => entry.id === id);
          if (!item) return null;
          return (
            <li key={id}>
              <p>
                <strong>{index + 1}.</strong> {item.label}
              </p>
              <div className="ls-viewer-controls">
                <LearningButton
                  variant="secondary"
                  aria-label={`Move up: ${item.label}`}
                  aria-disabled={index === 0}
                  onClick={() => move(index, -1, item.label)}
                >
                  Move up
                </LearningButton>
                <LearningButton
                  variant="secondary"
                  aria-label={`Move down: ${item.label}`}
                  aria-disabled={index === ids.length - 1}
                  onClick={() => move(index, 1, item.label)}
                >
                  Move down
                </LearningButton>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="ls-viewer-status" role="status">
        {announcement}
      </p>
    </>
  );
}

function PracticeCard({
  question,
  saved,
  onResult,
}: {
  question: PracticeQuestion;
  saved?: QuestionProgress;
  onResult: (outcome: 'correct' | 'incorrect') => void;
}) {
  const [answer, setAnswer] = useState<Response>(() =>
    question.kind === 'ordering' ? initialOrder(question) : undefined,
  );
  const [message, setMessage] = useState('');
  const [unsubmitted, setUnsubmitted] = useState(false);
  const feedbackId = useId();
  function choose(next: Response) {
    setAnswer(next);
    setMessage('');
    setUnsubmitted(true);
  }
  return (
    <LearningCard>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const outcome = scorePractice(question, answer);
          if (outcome === 'incomplete') {
            setMessage(
              question.kind === 'matching'
                ? 'Choose a different match for each item before checking.'
                : 'Choose or enter an answer before checking.',
            );
            return;
          }
          setMessage('');
          setUnsubmitted(false);
          onResult(outcome);
        }}
      >
        <fieldset className="ls-practice-field" aria-describedby={feedbackId}>
          <legend>{question.prompt}</legend>
          {(question.kind === 'multiple_choice' ||
            question.kind === 'true_false') && (
            <ChoiceInput question={question} choose={choose} />
          )}
          {question.kind === 'fill_blank' && (
            <label className="ls-match-field">
              Your answer
              <input
                type="text"
                autoComplete="off"
                maxLength={160}
                onChange={(event) => choose(event.currentTarget.value)}
              />
            </label>
          )}
          {question.kind === 'matching' && (
            <MatchingInput question={question} choose={choose} />
          )}
          {question.kind === 'ordering' && (
            <OrderingInput question={question} choose={choose} />
          )}
          <LearningButton type="submit">Check answer</LearningButton>
          <div id={feedbackId} role="status" className="ls-practice-feedback">
            {message ? (
              <p>{message}</p>
            ) : saved?.last === 'correct' && !unsubmitted ? (
              <p>
                <strong>Correct.</strong> {question.correctFeedback}
              </p>
            ) : saved?.last === 'incorrect' ? (
              <>
                <p>
                  <strong>Not quite yet.</strong> Have another go when you’re
                  ready.
                </p>
                {saved.wrong === 1 && (
                  <p>
                    <strong>Hint:</strong> {question.hint}
                  </p>
                )}
                {saved.wrong >= 2 && (
                  <p>
                    <strong>Worked solution:</strong> {question.workedSolution}
                  </p>
                )}
              </>
            ) : null}
          </div>
        </fieldset>
      </form>
    </LearningCard>
  );
}

export function PractisePanel({
  blocks,
  checks,
  onResult,
}: {
  blocks: readonly PracticeBlock[];
  checks: Readonly<Record<string, QuestionProgress>>;
  onResult: (question: string, outcome: 'correct' | 'incorrect') => void;
}) {
  return (
    <div className="ls-viewer-stack">
      <h2>Practise what you learned</h2>
      <p>Try each question. You can have as many goes as you need.</p>
      {blocks.map((block) => (
        <section key={block.id} className="ls-viewer-stack">
          <h3>{block.title}</h3>
          {block.questions.map((question) => (
            <PracticeCard
              key={question.id}
              question={question}
              saved={
                Object.hasOwn(checks, question.id)
                  ? checks[question.id]
                  : undefined
              }
              onResult={(outcome) => onResult(question.id, outcome)}
            />
          ))}
        </section>
      ))}
    </div>
  );
}
