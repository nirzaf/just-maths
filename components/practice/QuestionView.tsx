'use client';

import React, { useEffect, useRef, useState } from 'react';
import type {
  AnswerValue,
  InteractiveManipulativeSpec,
  QuestionItem,
  Rational,
} from '@/lib/curriculum/types';
import {
  ManipulativeExplorerControls,
  ManipulativeControls,
  ManipulativeSvg,
} from '@/components/manipulatives/registry';
import { createStimulusForProblem } from '@/lib/practice/stimulus';

function formatRational(r: Rational): string {
  return r.d === 1 ? String(r.n) : `${r.n}/${r.d}`;
}

export function serializeAnswerValue(val: AnswerValue): string {
  switch (val.kind) {
    case 'rational':
      return `${formatRational(val.value)}${val.unit && val.unit !== 'none' ? ` ${val.unit}` : ''}`;
    case 'text':
      return val.value;
    case 'relation':
      return val.value;
    case 'boolean':
      return val.value ? 'true' : 'false';
    case 'angle':
      return `${val.degrees}`;
    case 'list':
      return val.values.map(formatRational).join(', ');
    case 'pairs':
      return val.values
        .map(([a, b]) => `(${formatRational(a)}, ${formatRational(b)})`)
        .join(', ');
    case 'tuple':
      return val.values.map(serializeAnswerValue).join(', ');
    case 'points':
      return val.values.map((p) => `(${p.x}, ${p.y})`).join(', ');
    case 'choice':
      return val.ids.join(', ');
    case 'table':
      return JSON.stringify(val.cells.map((row) => row.map(formatRational)));
  }
}

export interface QuestionViewProps {
  question: QuestionItem;
  rawDraft: string;
  response: AnswerValue | null;
  onChangeDraft: (nextRaw: string) => void;
  disabled: boolean;
  idPrefix: string;
  reducedMotion?: boolean;
  onSubmitEnter?: () => void;
}

export function QuestionView({
  question,
  rawDraft,
  response,
  onChangeDraft,
  disabled,
  idPrefix,
  reducedMotion = false,
  onSubmitEnter,
}: QuestionViewProps) {
  const initialSpec =
    question.stimulus ??
    createStimulusForProblem(question.model, `prac-${question.id}-model`);
  const [localSpec, setLocalSpec] =
    useState<InteractiveManipulativeSpec | null>(initialSpec);
  const [exploring, setExploring] = useState(false);
  const [undoDrafts, setUndoDrafts] = useState<string[]>([]);
  const [undoSpecs, setUndoSpecs] = useState<InteractiveManipulativeSpec[]>([]);
  const latestDraft = useRef(rawDraft);
  const latestSpec = useRef<InteractiveManipulativeSpec | null>(initialSpec);

  useEffect(() => {
    const next =
      question.stimulus ??
      createStimulusForProblem(question.model, `prac-${question.id}-model`);
    setLocalSpec(next);
    latestSpec.current = next;
    setExploring(false);
    setUndoDrafts([]);
    setUndoSpecs([]);
    latestDraft.current = '';
  }, [question.id, question.model, question.stimulus]);

  useEffect(() => {
    if (latestDraft.current !== rawDraft) {
      setUndoDrafts((current) => [...current, latestDraft.current].slice(-12));
      latestDraft.current = rawDraft;
    }
  }, [rawDraft]);

  const handleManipulativeChange = (val: AnswerValue) => {
    onChangeDraft(serializeAnswerValue(val));
  };

  const handleSpecChange = (next: InteractiveManipulativeSpec) => {
    const previous = latestSpec.current;
    if (exploring && previous && previous !== next) {
      setUndoSpecs((current) => [...current, previous].slice(-12));
    }
    latestSpec.current = next;
    setLocalSpec(next);
  };

  const setExplorationMode = (next: boolean) => {
    setExploring(next);
    setUndoSpecs([]);
    setLocalSpec((current) => {
      if (!current) return current;
      const original =
        question.stimulus ??
        createStimulusForProblem(question.model, `prac-${question.id}-model`);
      const updated: InteractiveManipulativeSpec = next
        ? { ...current, mode: 'explore', showAnswer: false }
        : { ...original, mode: 'guided', showAnswer: false };
      latestSpec.current = updated;
      return updated;
    });
  };

  const resetActivity = () => {
    const original =
      question.stimulus ??
      createStimulusForProblem(question.model, `prac-${question.id}-model`);
    const updated: InteractiveManipulativeSpec = {
      ...original,
      mode: exploring ? 'explore' : 'guided',
      showAnswer: false,
    };
    latestSpec.current = updated;
    setLocalSpec(updated);
    setUndoDrafts([]);
    setUndoSpecs([]);
    latestDraft.current = '';
    onChangeDraft('');
  };

  const undoAnswer = () => {
    const previous = undoDrafts.at(-1);
    if (previous === undefined) return;
    setUndoDrafts((current) => current.slice(0, -1));
    latestDraft.current = previous;
    onChangeDraft(previous);
  };

  const undoModel = () => {
    const previous = undoSpecs.at(-1);
    if (!previous) return;
    latestSpec.current = previous;
    setLocalSpec(previous);
    setUndoSpecs((current) => current.slice(0, -1));
  };

  const renderInput = () => {
    if (question.answerKind === 'choice' && question.choices.length > 0) {
      return (
        <div
          role="radiogroup"
          aria-label="Answer choices"
          className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
        >
          {question.choices.map((ch) => {
            const selected = rawDraft === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={disabled}
                onClick={() => onChangeDraft(ch.id)}
                className={`min-h-[44px] text-left px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors cursor-pointer disabled:cursor-not-allowed ${
                  selected
                    ? 'border-sky-600 bg-sky-50 text-sky-950 ring-2 ring-sky-200'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                }`}
              >
                {ch.label}
              </button>
            );
          })}
        </div>
      );
    }

    if (question.answerKind === 'relation') {
      return (
        <div
          role="radiogroup"
          aria-label="Comparison relation"
          className="flex gap-2"
        >
          {(['<', '=', '>'] as const).map((sym) => {
            const selected = rawDraft.trim() === sym;
            return (
              <button
                key={sym}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={disabled}
                onClick={() => onChangeDraft(sym)}
                className={`min-h-[44px] min-w-[56px] px-4 py-2 rounded-xl border text-base font-bold font-mono cursor-pointer ${
                  selected
                    ? 'border-sky-600 bg-sky-50 text-sky-950 ring-2 ring-sky-200'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                }`}
              >
                {sym}
              </button>
            );
          })}
        </div>
      );
    }

    if (question.answerKind === 'boolean') {
      return (
        <div
          role="radiogroup"
          aria-label="True or False"
          className="flex gap-2"
        >
          {[
            { id: 'true', label: 'True' },
            { id: 'false', label: 'False' },
          ].map((opt) => {
            const selected = rawDraft.trim().toLowerCase() === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={disabled}
                onClick={() => onChangeDraft(opt.id)}
                className={`min-h-[44px] px-5 py-2 rounded-xl border text-sm font-semibold cursor-pointer ${
                  selected
                    ? 'border-sky-600 bg-sky-50 text-sky-950 ring-2 ring-sky-200'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      );
    }

    if (
      question.expected.kind === 'points' &&
      question.expected.values.length === 1
    ) {
      const match = rawDraft.match(
        /^\s*\(?\s*([^,\s)]*)\s*,\s*([^,\s)]*)\s*\)?\s*$/,
      );
      const xVal = match ? match[1] : '';
      const yVal = match ? match[2] : '';
      const updateXY = (nx: string, ny: string) => {
        onChangeDraft(`(${nx}, ${ny})`);
      };
      return (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700">
            <span>x =</span>
            <input
              type="text"
              inputMode="numeric"
              disabled={disabled}
              value={xVal}
              onChange={(e) => updateXY(e.target.value, yVal)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && onSubmitEnter) onSubmitEnter();
              }}
              placeholder="0"
              className="w-24 rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </label>
          <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700">
            <span>y =</span>
            <input
              type="text"
              inputMode="numeric"
              disabled={disabled}
              value={yVal}
              onChange={(e) => updateXY(xVal, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && onSubmitEnter) onSubmitEnter();
              }}
              placeholder="0"
              className="w-24 rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </label>
        </div>
      );
    }

    if (question.expected.kind === 'tuple') {
      const count = question.expected.values.length;
      const tokens =
        rawDraft.includes(':') &&
        count === 2 &&
        question.model.solver === 'time'
          ? rawDraft.split(':')
          : rawDraft.split(',');
      const updateSlot = (idx: number, nextPart: string) => {
        const next = Array.from({ length: count }, (_, i) =>
          i === idx ? nextPart.trim() : (tokens[i] ?? '').trim(),
        );
        onChangeDraft(next.join(', '));
      };
      return (
        <div className="flex flex-wrap items-center gap-3">
          {Array.from({ length: count }, (_, idx) => (
            <label
              key={idx}
              className="flex flex-col gap-1 text-xs font-medium text-slate-600"
            >
              <span>Part {idx + 1}</span>
              <input
                type="text"
                disabled={disabled}
                value={(tokens[idx] ?? '').trim()}
                onChange={(e) => updateSlot(idx, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && onSubmitEnter) onSubmitEnter();
                }}
                className="w-36 rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </label>
          ))}
        </div>
      );
    }

    if (question.expected.kind === 'table') {
      const rows = question.expected.cells.length;
      const cols = question.expected.cells[0]?.length ?? 1;
      let matrix: string[][] = Array.from({ length: rows }, () =>
        Array.from({ length: cols }, () => ''),
      );
      try {
        const parsed = JSON.parse(rawDraft);
        if (Array.isArray(parsed)) {
          matrix = Array.from({ length: rows }, (_, r) =>
            Array.from({ length: cols }, (_, c) =>
              parsed[r]?.[c] !== undefined ? String(parsed[r][c]) : '',
            ),
          );
        }
      } catch {
        // leave blank editable grid
      }
      const updateCell = (r: number, c: number, val: string) => {
        const next = matrix.map((row, ri) =>
          row.map((cell, ci) => (ri === r && ci === c ? val : cell)),
        );
        onChangeDraft(JSON.stringify(next));
      };
      return (
        <div className="overflow-x-auto">
          <table className="border-collapse border border-slate-300 text-xs">
            <tbody>
              {matrix.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="border border-slate-300 p-1">
                      <input
                        type="text"
                        aria-label={`Table row ${ri + 1} column ${ci + 1}`}
                        disabled={disabled}
                        value={cell}
                        onChange={(e) =>
                          updateCell(ri, cIdxOrVal(ci), e.target.value)
                        }
                        className="w-16 rounded px-2 py-1 text-center text-sm text-slate-900"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    const unit = question.grading.requiredUnit;
    const unitBadge =
      unit && unit !== 'none'
        ? unit === 'degree'
          ? '°'
          : unit === 'percent'
            ? '%'
            : unit
        : null;

    return (
      <div className="flex items-center gap-2 max-w-md">
        <input
          type="text"
          aria-label="Your answer"
          disabled={disabled}
          value={rawDraft}
          onChange={(e) => onChangeDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && onSubmitEnter) onSubmitEnter();
          }}
          placeholder={
            question.answerKind === 'list'
              ? 'e.g. 1, 2, 3, 6'
              : question.answerKind === 'pairs'
                ? 'e.g. (1, 12), (2, 6)'
                : 'Type your answer...'
          }
          className="flex-1 min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 bg-white"
        />
        {unitBadge && (
          <span className="px-2.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-mono font-semibold text-slate-700">
            {unitBadge}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <p className="text-base font-medium text-slate-950 leading-relaxed">
        {question.prompt}
      </p>

      {localSpec && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="inline-flex rounded-lg border border-slate-200 bg-white p-1"
              role="group"
              aria-label="Practice activity mode"
            >
              <button
                type="button"
                aria-pressed={!exploring}
                onClick={() => setExplorationMode(false)}
                className={`min-h-[40px] rounded-md px-3 text-sm font-semibold ${!exploring ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-50'}`}
              >
                Answer
              </button>
              <button
                type="button"
                aria-pressed={exploring}
                onClick={() => setExplorationMode(true)}
                className={`min-h-[40px] rounded-md px-3 text-sm font-semibold ${exploring ? 'bg-sky-700 text-white' : 'text-slate-700 hover:bg-slate-50'}`}
              >
                Explore model
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {!exploring && (
                <button
                  type="button"
                  disabled={disabled || undoDrafts.length === 0}
                  onClick={undoAnswer}
                  className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 disabled:opacity-50"
                >
                  Undo answer
                </button>
              )}
              {exploring && (
                <button
                  type="button"
                  disabled={disabled || undoSpecs.length === 0}
                  onClick={undoModel}
                  className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 disabled:opacity-50"
                >
                  Undo model
                </button>
              )}
              <button
                type="button"
                disabled={disabled}
                onClick={resetActivity}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700"
              >
                Reset activity
              </button>
            </div>
          </div>
          <p className="text-xs text-slate-600" aria-live="polite">
            {exploring
              ? 'Exploration mode: change the model and watch its mathematical value update. Your answer is not graded until you switch back to Answer.'
              : 'Answer mode: use the diagram or answer controls, then check your answer.'}
          </p>
          <svg
            viewBox="0 0 1280 720"
            className="w-full max-w-2xl h-auto mx-auto block"
            role="img"
            aria-label={localSpec.label}
          >
            <ManipulativeSvg
              spec={localSpec}
              response={response}
              onChange={handleManipulativeChange}
              onSpecChange={handleSpecChange}
              disabled={disabled}
              idPrefix={idPrefix}
              reducedMotion={reducedMotion}
              renderMode="live"
            />
          </svg>
          <div className="border-t border-slate-200 pt-2.5">
            {exploring ? (
              <ManipulativeExplorerControls
                spec={localSpec}
                onSpecChange={handleSpecChange}
              />
            ) : (
              <ManipulativeControls
                spec={localSpec}
                response={response}
                onChange={handleManipulativeChange}
                onSpecChange={handleSpecChange}
                disabled={disabled}
              />
            )}
          </div>
        </div>
      )}

      {renderInput()}
    </div>
  );
}

function cIdxOrVal(n: number): number {
  return n;
}
