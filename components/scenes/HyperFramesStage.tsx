'use client';

import React from 'react';
import {
  formatTimecode,
  getCueAtTime,
  getSceneAtTime,
  getSceneLocalTime,
  LESSON_META,
  TOTAL_DURATION_SEC,
} from '@/lib/lesson-timeline';
import { Scene1WhatIsAngle } from './Scene1WhatIsAngle';
import { Scene2TypesOfAngles } from './Scene2TypesOfAngles';
import { Scene3ProtractorAnatomy } from './Scene3ProtractorAnatomy';
import { Scene4MeasuringAngles } from './Scene4MeasuringAngles';
import { Scene5DrawingAngles } from './Scene5DrawingAngles';
import { Scene6ReflexAngles } from './Scene6ReflexAngles';
import { Scene7CommonMistakes } from './Scene7CommonMistakes';
import { Scene8KnowledgeCheck } from './Scene8KnowledgeCheck';
import { Scene9Summary } from './Scene9Summary';

interface HyperFramesStageProps {
  currentTime: number;
  subtitlesEnabled: boolean;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  selectedQuizAnswers: Record<number, string>;
  onSelectQuizAnswer: (questionId: number, option: string) => void;
}

/**
 * Deterministic 16:9 (1280×720) HyperFrames video stage.
 * Every visual element across all 9 scenes is computed purely from `currentTime`.
 */
export function HyperFramesStage({
  currentTime,
  subtitlesEnabled,
  svgRef,
  selectedQuizAnswers,
  onSelectQuizAnswer,
}: HyperFramesStageProps) {
  const scene = getSceneAtTime(currentTime);
  const localTime = getSceneLocalTime(currentTime, scene);
  const activeCue = getCueAtTime(currentTime);

  return (
    <div
      className="relative w-full aspect-video rounded-2xl overflow-hidden bg-[#F8FAFC] border border-slate-200 shadow-sm select-none"
      data-testid="hyperframes-stage"
      data-scene-id={scene.id}
      data-time={currentTime.toFixed(2)}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 1280 720"
        className="w-full h-full block"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`Scene ${scene.number}: ${scene.title}`}
      >
        <defs>
          <pattern
            id="hf-grid"
            width="32"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r="1.2" fill="#CBD5E1" opacity="0.55" />
          </pattern>
        </defs>

        {/* Clean architectural light drafting background */}
        <rect x={0} y={0} width={1280} height={720} fill="#F8FAFC" />
        <rect x={0} y={76} width={1280} height={544} fill="url(#hf-grid)" />

        {/* Clean Top Scene Header Bar inside 16:9 video frame */}
        <rect x={0} y={0} width={1280} height={76} fill="#FFFFFF" />
        <line
          x1={0}
          y1={76}
          x2={1280}
          y2={76}
          stroke="#E2E8F0"
          strokeWidth={1.5}
        />

        <text
          x={40}
          y={34}
          fill="#0284C7"
          fontSize={14}
          fontWeight={700}
          fontFamily="var(--font-outfit), sans-serif"
        >
          {LESSON_META.publisher} · {LESSON_META.grade}
        </text>
        <text
          x={40}
          y={58}
          fill="#0F172A"
          fontSize={22}
          fontWeight={700}
          fontFamily="var(--font-outfit), sans-serif"
        >
          Scene {scene.number}: {scene.title}
        </text>

        <text
          x={1240}
          y={45}
          textAnchor="end"
          fill="#475569"
          fontSize={16}
          fontWeight={600}
          fontFamily="var(--font-ibm-mono), monospace"
        >
          {formatTimecode(currentTime)} / {formatTimecode(TOTAL_DURATION_SEC)}
        </text>

        {/* Active Scene Renderer */}
        {scene.id === 'scene-1' && <Scene1WhatIsAngle localTime={localTime} />}
        {scene.id === 'scene-2' && (
          <Scene2TypesOfAngles localTime={localTime} />
        )}
        {scene.id === 'scene-3' && (
          <Scene3ProtractorAnatomy localTime={localTime} />
        )}
        {scene.id === 'scene-4' && (
          <Scene4MeasuringAngles localTime={localTime} />
        )}
        {scene.id === 'scene-5' && (
          <Scene5DrawingAngles localTime={localTime} />
        )}
        {scene.id === 'scene-6' && <Scene6ReflexAngles localTime={localTime} />}
        {scene.id === 'scene-7' && (
          <Scene7CommonMistakes localTime={localTime} />
        )}
        {scene.id === 'scene-8' && (
          <Scene8KnowledgeCheck
            globalTime={currentTime}
            selectedAnswers={selectedQuizAnswers}
            onSelectAnswer={onSelectQuizAnswer}
          />
        )}
        {scene.id === 'scene-9' && <Scene9Summary localTime={localTime} />}

        {/* Synchronized Large Readable Subtitles Overlay (baked into SVG so WebM export captures captions too!) */}
        {subtitlesEnabled && activeCue && (
          <g>
            <rect
              x={80}
              y={612}
              width={1120}
              height={88}
              rx={14}
              fill="rgba(15, 23, 42, 0.90)"
            />
            <foreignObject x={108} y={620} width={1064} height={74}>
              <div className="w-full h-full flex items-center justify-center text-center text-[19px] leading-snug font-medium text-white font-sans px-2">
                {activeCue.text}
              </div>
            </foreignObject>
          </g>
        )}
      </svg>
    </div>
  );
}
