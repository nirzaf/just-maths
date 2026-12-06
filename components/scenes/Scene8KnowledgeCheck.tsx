import React from 'react';
import {
  describeAngleArc,
  describeAngleSector,
  easeInOutCubic,
  polarToCartesian,
  segmentProgress,
} from '@/lib/angles-math';
import { QUIZ_QUESTIONS } from '@/lib/lesson-timeline';
import { ProtractorSVG } from '@/components/geometry/ProtractorSVG';
import {
  AngleRaySVG,
  PencilSVG,
  VertexDotSVG,
} from '@/components/geometry/DrawingToolsSVG';

interface SceneProps {
  globalTime: number; // 314 .. 368s
  selectedAnswers: Record<number, string>;
  onSelectAnswer?: (questionId: number, option: string) => void;
}

export function Scene8KnowledgeCheck({
  globalTime,
  selectedAnswers,
  onSelectAnswer,
}: SceneProps) {
  const q =
    QUIZ_QUESTIONS.find(
      (item) => globalTime >= item.startSec && globalTime < item.endSec,
    ) ?? QUIZ_QUESTIONS[QUIZ_QUESTIONS.length - 1];

  const userChoice = selectedAnswers[q.id];
  const isRevealed = globalTime >= q.revealSec || Boolean(userChoice);
  const thinkRemaining = Math.max(0, Math.ceil(q.revealSec - globalTime));
  const thinkProgress = segmentProgress(globalTime, q.startSec, q.revealSec);

  const cx = 365;
  const cy = 445;

  return (
    <g>
      {/* Left Illustrated Geometry Card */}
      <rect
        x={64}
        y={108}
        width={616}
        height={476}
        rx={18}
        fill="#FFFFFF"
        stroke="#E2E8F0"
        strokeWidth={1.8}
      />

      <text
        x={92}
        y={146}
        fill="#0284C7"
        fontSize={14}
        fontWeight={700}
        fontFamily="var(--font-outfit), sans-serif"
      >
        Question {q.id} of {QUIZ_QUESTIONS.length}
      </text>

      {/* Visual Diagram for each question */}
      {(q.id === 1 || q.id === 2) && q.targetDeg && (
        <g>
          <path
            d={describeAngleSector(cx, cy, 108, 0, q.targetDeg)}
            fill={
              q.id === 1 ? 'rgba(2, 132, 199, 0.2)' : 'rgba(217, 119, 6, 0.2)'
            }
          />
          <path
            d={describeAngleArc(cx, cy, 108, 0, q.targetDeg)}
            fill="none"
            stroke={q.id === 1 ? '#0284C7' : '#D97706'}
            strokeWidth={4}
          />
          <AngleRaySVG
            cx={cx}
            cy={cy}
            angleDeg={0}
            length={220}
            color="#1E3A8A"
            strokeWidth={5}
          />
          <AngleRaySVG
            cx={cx}
            cy={cy}
            angleDeg={q.targetDeg}
            length={220}
            color="#1E3A8A"
            strokeWidth={5}
          />
          <VertexDotSVG cx={cx} cy={cy} radius={7.5} />
          <text
            x={polarToCartesian(cx, cy, 145, q.targetDeg / 2).x}
            y={polarToCartesian(cx, cy, 145, q.targetDeg / 2).y}
            textAnchor="middle"
            fill="#0F172A"
            fontSize={30}
            fontWeight={700}
            fontFamily="var(--font-ibm-mono), monospace"
          >
            {q.targetDeg}°
          </text>
        </g>
      )}

      {/* Q3: Measure illustrated 70° angle on protractor */}
      {q.id === 3 && (
        <g>
          <path
            d={describeAngleSector(cx, cy, 100, 0, 70)}
            fill="rgba(2, 132, 199, 0.18)"
          />
          <AngleRaySVG
            cx={cx}
            cy={cy}
            angleDeg={0}
            length={245}
            color="#1E3A8A"
            strokeWidth={5}
          />
          <AngleRaySVG
            cx={cx}
            cy={cy}
            angleDeg={70}
            length={245}
            color="#1E3A8A"
            strokeWidth={5}
          />
          <VertexDotSVG cx={cx} cy={cy} radius={7} />
          <ProtractorSVG
            cx={cx}
            cy={cy}
            radius={220}
            opacity={0.94}
            highlightScale={isRevealed ? 'inner' : null}
            highlightAngleDeg={isRevealed ? 70 : null}
          />
        </g>
      )}

      {/* Q4: Left-pointing starting arm */}
      {q.id === 4 && (
        <g>
          <AngleRaySVG
            cx={cx}
            cy={cy}
            angleDeg={180}
            length={245}
            color="#1E3A8A"
            strokeWidth={5}
          />
          <AngleRaySVG
            cx={cx}
            cy={cy}
            angleDeg={65}
            length={245}
            color="#1E3A8A"
            strokeWidth={5}
          />
          <VertexDotSVG cx={cx} cy={cy} radius={7} />
          <ProtractorSVG
            cx={cx}
            cy={cy}
            radius={220}
            opacity={0.94}
            highlightPart={isRevealed ? 'outer' : 'zeros'}
          />
          <text
            x={cx - 135}
            y={cy + 46}
            textAnchor="middle"
            fill="#B45309"
            fontSize={15}
            fontWeight={700}
            fontFamily="var(--font-outfit), sans-serif"
          >
            ← Starting arm points LEFT
          </text>
        </g>
      )}

      {/* Q5 (75°) and Q6 (140°): Guided Drawing Verification */}
      {(q.id === 5 || q.id === 6) && q.targetDeg && (
        <g>
          <AngleRaySVG
            cx={cx}
            cy={cy}
            angleDeg={0}
            length={240}
            color="#1E3A8A"
            strokeWidth={5}
          />
          <VertexDotSVG cx={cx} cy={cy} radius={7} />
          <ProtractorSVG
            cx={cx}
            cy={cy}
            radius={218}
            opacity={isRevealed ? 0.85 : 0.94}
            highlightScale="inner"
            highlightAngleDeg={isRevealed ? q.targetDeg : null}
          />
          {isRevealed && (
            <g>
              <path
                d={describeAngleSector(cx, cy, 92, 0, q.targetDeg)}
                fill={
                  q.id === 5
                    ? 'rgba(2, 132, 199, 0.2)'
                    : 'rgba(217, 119, 6, 0.2)'
                }
              />
              <AngleRaySVG
                cx={cx}
                cy={cy}
                angleDeg={q.targetDeg}
                length={
                  240 *
                  easeInOutCubic(
                    segmentProgress(globalTime, q.revealSec, q.revealSec + 1.2),
                  )
                }
                color="#059669"
                strokeWidth={5}
              />
              <PencilSVG
                tipX={polarToCartesian(cx, cy, 226, q.targetDeg).x}
                tipY={polarToCartesian(cx, cy, 226, q.targetDeg).y}
              />
            </g>
          )}
        </g>
      )}

      {/* Q7: Reflex angle when smaller angle is 80° */}
      {q.id === 7 && (
        <g>
          <path
            d={describeAngleSector(cx, cy - 60, 108, 80, 280)}
            fill="rgba(225, 29, 72, 0.17)"
          />
          <path
            d={describeAngleArc(cx, cy - 60, 108, 80, 280)}
            fill="none"
            stroke="#E11D48"
            strokeWidth={4.2}
          />
          <path
            d={describeAngleSector(cx, cy - 60, 74, 0, 80)}
            fill="rgba(2, 132, 199, 0.22)"
          />
          <AngleRaySVG
            cx={cx}
            cy={cy - 60}
            angleDeg={0}
            length={195}
            color="#1E3A8A"
            strokeWidth={5}
          />
          <AngleRaySVG
            cx={cx}
            cy={cy - 60}
            angleDeg={80}
            length={195}
            color="#1E3A8A"
            strokeWidth={5}
          />
          <VertexDotSVG cx={cx} cy={cy - 60} radius={7} />
          <text
            x={cx + 58}
            y={cy - 102}
            fill="#0369A1"
            fontSize={22}
            fontWeight={700}
            fontFamily="var(--font-ibm-mono), monospace"
          >
            80°
          </text>
          <text
            x={cx - 88}
            y={cy + 65}
            fill="#BE123C"
            fontSize={26}
            fontWeight={700}
            fontFamily="var(--font-ibm-mono), monospace"
          >
            {isRevealed ? '280°' : '?°'}
          </text>
        </g>
      )}

      {/* Right Interactive Question & Answer Card */}
      <rect
        x={704}
        y={108}
        width={512}
        height={476}
        rx={18}
        fill="#FFFFFF"
        stroke="#CBD5E1"
        strokeWidth={1.8}
      />

      <foreignObject x={734} y={132} width={452} height={430}>
        <div className="flex flex-col h-full justify-between font-sans">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
              <span>
                Knowledge Check · Q{q.id} / {QUIZ_QUESTIONS.length}
              </span>
              {!isRevealed ? (
                <span className="font-mono tabular-nums text-sky-700">
                  Thinking time: {thinkRemaining}s
                </span>
              ) : (
                <span className="text-emerald-700">Answer revealed</span>
              )}
            </div>

            {/* Thinking progress bar */}
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden mb-4">
              <div
                className="h-full bg-sky-600 transition-all duration-150"
                style={{ width: `${Math.round(thinkProgress * 100)}%` }}
              />
            </div>

            <h3 className="text-[22px] font-bold text-slate-900 leading-snug mb-4 font-display">
              {q.prompt}
            </h3>

            <div className="space-y-2.5">
              {(q.options ?? []).map((opt) => {
                const isCorrect = opt === q.correctAnswer;
                const isSelected = userChoice === opt;
                let styleClass =
                  'bg-slate-50 border-slate-200 text-slate-800 hover:bg-sky-50 hover:border-sky-300';
                if (isRevealed) {
                  if (isCorrect) {
                    styleClass =
                      'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                  } else if (isSelected && !isCorrect) {
                    styleClass = 'bg-rose-50 border-rose-400 text-rose-900';
                  } else {
                    styleClass = 'bg-slate-50 border-slate-200 text-slate-400';
                  }
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => onSelectAnswer?.(q.id, opt)}
                    className={`w-full text-left px-4 py-2.5 rounded-xl border text-[15px] transition-colors flex items-center justify-between cursor-pointer ${styleClass}`}
                  >
                    <span>{opt}</span>
                    {isRevealed && isCorrect && (
                      <span className="text-emerald-700 font-bold text-sm">
                        ✓ Correct
                      </span>
                    )}
                    {isRevealed && isSelected && !isCorrect && (
                      <span className="text-rose-700 font-bold text-sm">
                        ✗ Try again
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {isRevealed ? (
            <div className="mt-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[14px] text-emerald-900 leading-snug">
              <strong>Explanation:</strong> {q.explanation}
            </div>
          ) : (
            <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-[13.5px] text-slate-600">
              Click an answer above to test yourself, or wait for the guided
              reveal.
            </div>
          )}
        </div>
      </foreignObject>
    </g>
  );
}
