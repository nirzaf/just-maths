'use client';

import React, { useState } from 'react';
import {
  calculateReflexAngle,
  classifyAngle,
  describeAngleArc,
  describeAngleSector,
  describeRightAngleSquare,
  determineProtractorScale,
  evaluateDrawnAngle,
  polarToCartesian,
} from '@/lib/angles-math';
import { ProtractorSVG } from '@/components/geometry/ProtractorSVG';
import {
  AngleRaySVG,
  PencilSVG,
  VertexDotSVG,
} from '@/components/geometry/DrawingToolsSVG';
import {
  CheckCircle2,
  Compass,
  Pencil,
  RotateCcw,
  XCircle,
} from 'lucide-react';

type LabMode = 'explore' | 'draw';

const DRAW_CHALLENGES = [
  { id: 'c1', targetDeg: 65, label: '65° Acute Angle' },
  { id: 'c2', targetDeg: 75, label: '75° Acute Angle' },
  { id: 'c3', targetDeg: 90, label: '90° Right Angle' },
  { id: 'c4', targetDeg: 125, label: '125° Obtuse Angle' },
  { id: 'c5', targetDeg: 140, label: '140° Obtuse Angle' },
];

const QUICK_PRESETS = [0, 45, 60, 90, 120, 145, 180, 250, 360];

export function PracticeLab() {
  const [mode, setMode] = useState<LabMode>('explore');
  const [angleDeg, setAngleDeg] = useState<number>(60);
  const [baseDirection, setBaseDirection] = useState<'right' | 'left'>('right');
  const [showProtractor, setShowProtractor] = useState<boolean>(true);
  const [challengeIdx, setChallengeIdx] = useState<number>(0);
  const [drawnDeg, setDrawnDeg] = useState<number>(30);
  const [checkResult, setCheckResult] = useState<{
    isAccurate: boolean;
    feedback: string;
  } | null>(null);

  const activeAngle = mode === 'explore' ? angleDeg : drawnDeg;
  const effectiveBaseDir = mode === 'draw' ? 'right' : baseDirection;
  const classification = classifyAngle(activeAngle);
  const scaleGuide = determineProtractorScale(effectiveBaseDir);
  const challenge = DRAW_CHALLENGES[challengeIdx];

  const isReflex = activeAngle > 180 && activeAngle < 360;
  const smallerInterior = isReflex ? 360 - activeAngle : activeAngle;

  // Geometry rendering coordinates
  const vx = 420;
  const vy = isReflex || activeAngle === 360 ? 270 : 350;
  const baseMathAngle = effectiveBaseDir === 'right' ? 0 : 180;
  const secondRayMathAngle =
    effectiveBaseDir === 'right'
      ? activeAngle
      : (180 - activeAngle + 360) % 360;
  const sweepDeg = effectiveBaseDir === 'right' ? activeAngle : -activeAngle;

  const isRightAngle = activeAngle === 90;
  const protMathAngle =
    activeAngle <= 180
      ? effectiveBaseDir === 'right'
        ? activeAngle
        : 180 - activeAngle
      : null;

  const handleCheckDrawing = () => {
    const res = evaluateDrawnAngle(challenge.targetDeg, drawnDeg, 3);
    setCheckResult({ isAccurate: res.isAccurate, feedback: res.feedback });
  };

  const handleSelectChallenge = (idx: number) => {
    setChallengeIdx(idx);
    setDrawnDeg(30);
    setCheckResult(null);
  };

  return (
    <section
      id="practice-lab"
      className="bg-white border border-slate-200 rounded-2xl p-6 lg:p-8"
      aria-label="Interactive Protractor Practice Lab"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Interactive Protractor Practice Lab
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Explore all angle types, switch between inner and outer protractor
            scales, or practise drawing exact angles.
          </p>
        </div>

        {/* Clean Segmented Control */}
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl shrink-0 self-start">
          <button
            type="button"
            onClick={() => {
              setMode('explore');
              setCheckResult(null);
            }}
            className={`inline-flex items-center gap-1 px-2 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:gap-2 sm:px-4 sm:text-sm ${
              mode === 'explore'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Compass className="w-4 h-4" />
            Explore &amp; Measure
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('draw');
              setCheckResult(null);
            }}
            className={`inline-flex items-center gap-1 px-2 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:gap-2 sm:px-4 sm:text-sm ${
              mode === 'draw'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Pencil className="w-4 h-4" />
            Draw Challenge
          </button>
        </div>
      </div>

      {/* Two-zone Interactive Sandbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-6 items-start">
        {/* Left Canvas Zone */}
        <div className="lg:col-span-8 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-4 drafting-grid">
          <svg
            viewBox="0 0 840 460"
            className="w-full h-auto block"
            role="img"
            aria-label={`Interactive angle diagram showing ${activeAngle} degrees`}
          >
            {/* Reference axes */}
            <line
              x1={vx - 260}
              y1={vy}
              x2={vx + 260}
              y2={vy}
              stroke="#E2E8F0"
              strokeWidth={1.2}
              strokeDasharray="5 5"
            />
            <line
              x1={vx}
              y1={vy - 240}
              x2={vx}
              y2={vy + 160}
              stroke="#E2E8F0"
              strokeWidth={1.2}
              strokeDasharray="5 5"
            />

            {/* Angle sector & arc */}
            {activeAngle > 0 && (
              <path
                d={describeAngleSector(vx, vy, 96, baseMathAngle, sweepDeg)}
                fill={classification.fill}
              />
            )}

            {isRightAngle ? (
              <path
                d={describeRightAngleSquare(
                  vx,
                  vy,
                  32,
                  baseMathAngle,
                  effectiveBaseDir === 'right' ? 1 : -1,
                )}
                fill="rgba(5, 150, 105, 0.25)"
                stroke="#059669"
                strokeWidth={3.2}
              />
            ) : (
              activeAngle > 0 && (
                <path
                  d={describeAngleArc(vx, vy, 96, baseMathAngle, sweepDeg)}
                  fill="none"
                  stroke={classification.color}
                  strokeWidth={3.6}
                />
              )
            )}

            {/* Angle Rays */}
            <AngleRaySVG
              cx={vx}
              cy={vy}
              angleDeg={baseMathAngle}
              length={260}
              color="#1E3A8A"
              strokeWidth={4.8}
            />
            <AngleRaySVG
              cx={vx}
              cy={vy}
              angleDeg={secondRayMathAngle}
              length={260}
              color={classification.color}
              strokeWidth={4.8}
            />
            <VertexDotSVG cx={vx} cy={vy} radius={7} />

            {/* Transparent 180° Protractor (shown when toggled on and angle <= 180°, or on interior reflex angle) */}
            {showProtractor && activeAngle <= 180 && (
              <ProtractorSVG
                cx={vx}
                cy={vy}
                radius={232}
                opacity={0.94}
                highlightScale={scaleGuide.scale}
                highlightAngleDeg={protMathAngle}
              />
            )}

            {/* Pencil tip in Draw mode */}
            {mode === 'draw' && (
              <PencilSVG
                tipX={polarToCartesian(vx, vy, 244, drawnDeg).x}
                tipY={polarToCartesian(vx, vy, 244, drawnDeg).y}
              />
            )}

            {/* Live angle badge in top-left of SVG */}
            <rect
              x={20}
              y={18}
              width={168}
              height={66}
              rx={12}
              fill="#FFFFFF"
              stroke="#CBD5E1"
              strokeWidth={1.4}
            />
            <text
              x={36}
              y={40}
              fill="#64748B"
              fontSize={12}
              fontWeight={600}
              fontFamily="var(--font-jakarta), sans-serif"
            >
              {mode === 'draw' ? 'Your Drawn Angle' : 'Measured Angle'}
            </text>
            <text
              x={36}
              y={72}
              fill={classification.color}
              fontSize={30}
              fontWeight={700}
              fontFamily="var(--font-ibm-mono), monospace"
            >
              {activeAngle}°
            </text>
          </svg>
        </div>

        {/* Right Control & Concept Deck */}
        <div className="lg:col-span-4 space-y-5">
          {mode === 'explore' ? (
            <>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="angle-slider"
                    className="text-sm font-semibold text-slate-900"
                  >
                    Rotate Angle Arm
                  </label>
                  <span className="font-mono tabular-nums text-base font-bold text-sky-700">
                    {angleDeg}°
                  </span>
                </div>
                <input
                  id="angle-slider"
                  type="range"
                  min={0}
                  max={360}
                  step={1}
                  value={angleDeg}
                  onChange={(e) => setAngleDeg(Number(e.target.value))}
                  className="w-full accent-sky-600 cursor-pointer"
                />
                <div className="flex justify-between text-xs font-mono text-slate-400">
                  <span>0°</span>
                  <span>90°</span>
                  <span>180°</span>
                  <span>270°</span>
                  <span>360°</span>
                </div>
              </div>

              {/* Quick preset buttons */}
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-2">
                  Jump to benchmark angle
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {QUICK_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAngleDeg(preset)}
                      className={`py-1.5 px-2 text-xs font-mono font-semibold rounded-lg border transition-colors cursor-pointer ${
                        angleDeg === preset
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {preset}°
                    </button>
                  ))}
                </div>
              </div>

              {/* Starting Arm Direction & Protractor Toggle */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-2">
                    Starting arm direction
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setBaseDirection('right')}
                      className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        baseDirection === 'right'
                          ? 'bg-sky-50 border-sky-500 text-sky-900'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Right → Inner scale
                    </button>
                    <button
                      type="button"
                      onClick={() => setBaseDirection('left')}
                      className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        baseDirection === 'left'
                          ? 'bg-amber-50 border-amber-500 text-amber-900'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Left → Outer scale
                    </button>
                  </div>
                </div>

                <label className="flex items-center justify-between py-2 px-3 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
                  <span className="text-sm font-medium text-slate-700">
                    Show transparent protractor
                  </span>
                  <input
                    type="checkbox"
                    checked={showProtractor}
                    onChange={(e) => setShowProtractor(e.target.checked)}
                    className="w-4 h-4 accent-sky-600"
                  />
                </label>
              </div>

              {/* Live Mathematical Classification Card */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div>
                  <h3
                    className="text-lg font-bold leading-snug"
                    style={{ color: classification.color }}
                  >
                    {classification.name}
                  </h3>
                  <p className="text-xs font-mono text-slate-500 mt-0.5">
                    {classification.rangeLabel}
                  </p>
                </div>
                <p className="text-sm text-slate-700">
                  {classification.shortRule}
                </p>
                <p className="text-xs text-slate-500">
                  Real-life example: {classification.realLifeExample}
                </p>

                {isReflex ? (
                  <div className="mt-2 pt-2 border-t border-slate-200 text-xs font-mono text-rose-700">
                    Reflex shortcut: 360° − {smallerInterior}° ={' '}
                    {calculateReflexAngle(smallerInterior)}°
                  </div>
                ) : (
                  <div className="mt-2 pt-2 border-t border-slate-200 text-xs text-slate-600">
                    <strong>Scale to read:</strong> {scaleGuide.directionLabel}
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Draw Angle Challenge Mode */
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-2">
                  Select a target angle to draw
                </p>
                <div className="space-y-1.5">
                  {DRAW_CHALLENGES.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectChallenge(idx)}
                      className={`w-full text-left px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                        idx === challengeIdx
                          ? 'bg-sky-50 border-sky-500 text-sky-900 font-semibold'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="draw-slider"
                    className="text-sm font-semibold text-slate-900"
                  >
                    Position pencil ray
                  </label>
                  <span className="font-mono tabular-nums text-base font-bold text-slate-900">
                    {drawnDeg}°
                  </span>
                </div>
                <input
                  id="draw-slider"
                  type="range"
                  min={5}
                  max={175}
                  step={1}
                  value={drawnDeg}
                  onChange={(e) => {
                    setDrawnDeg(Number(e.target.value));
                    setCheckResult(null);
                  }}
                  className="w-full accent-sky-600 cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCheckDrawing}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Check My Angle
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawnDeg(30);
                    setCheckResult(null);
                  }}
                  aria-label="Reset drawn angle"
                  className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              {checkResult && (
                <div
                  role="status"
                  className={`p-4 rounded-xl border text-sm flex items-start gap-2.5 ${
                    checkResult.isAccurate
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-rose-50 border-rose-300 text-rose-900'
                  }`}
                >
                  {checkResult.isAccurate ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <span>{checkResult.feedback}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
