import React from 'react';
import {
  formatRationalDisplay,
  rationalToNumber,
  reduceRational,
} from '../../lib/math/rational';
import type { ManipulativeProps } from './types';

export function FractionBars({
  spec,
  idPrefix,
  viewport,
}: ManipulativeProps<'fraction-bars'>) {
  if (!Number.isFinite(spec.wholeWidth) || spec.wholeWidth <= 0) {
    throw new RangeError('FractionBars wholeWidth must be positive');
  }
  const padX = 48;
  const maxVal = Math.max(
    1,
    ...spec.bars.map((b) => Math.ceil(Math.max(1, rationalToNumber(b.value)))),
  );
  const availableW = viewport.width - padX * 2 - 110;
  const wholePx = Math.min(spec.wholeWidth, availableW / maxVal);
  const startX = viewport.x + padX;
  const startY = viewport.y + 84;
  const barH = Math.min(
    54,
    (viewport.height - 140) / Math.max(1, spec.bars.length) - 18,
  );

  return (
    <g data-manipulative="fraction-bars">
      <title id={`${idPrefix}-fb-title`}>{spec.label}</title>
      <desc id={`${idPrefix}-fb-desc`}>{spec.instructions}</desc>
      <text
        x={viewport.x + 24}
        y={viewport.y + 34}
        fill="#0F172A"
        fontSize={22}
        fontWeight={700}
        fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
      >
        {spec.label}
      </text>
      {spec.bars.map((bar, bi) => {
        if (!Number.isInteger(bar.partitions) || bar.partitions <= 0) {
          throw new RangeError(
            'FractionBar partitions must be a positive integer',
          );
        }
        const y = startY + bi * (barH + 28);
        const valNum = Math.max(0, rationalToNumber(bar.value));
        const wholesCount = Math.max(1, Math.ceil(valNum || 1));
        const totalSegments = wholesCount * bar.partitions;
        const partW = wholePx / bar.partitions;
        const shadedWidth = valNum * wholePx;
        const red = reduceRational(bar.value);

        return (
          <g key={bar.id}>
            {Array.from({ length: totalSegments }, (_, si) => {
              const sx = startX + si * partW;
              const segStartPx = si * partW;
              const segEndPx = (si + 1) * partW;
              const fillRatio = Math.max(
                0,
                Math.min(1, (shadedWidth - segStartPx) / partW),
              );
              const isWholeBoundary = (si + 1) % bar.partitions === 0;
              return (
                <g key={si}>
                  <rect
                    x={sx}
                    y={y}
                    width={partW}
                    height={barH}
                    fill="#FFFFFF"
                    stroke="#94A3B8"
                    strokeWidth={1.2}
                  />
                  {fillRatio > 0 && (
                    <rect
                      x={sx + 0.5}
                      y={y + 0.5}
                      width={Math.max(0, partW * fillRatio - 1)}
                      height={barH - 1}
                      fill={bi % 2 === 0 ? '#0284C7' : '#059669'}
                      opacity={0.78}
                    />
                  )}
                  {isWholeBoundary && segEndPx > 0 && (
                    <line
                      x1={sx + partW}
                      y1={y - 6}
                      x2={sx + partW}
                      y2={y + barH + 6}
                      stroke="#0F172A"
                      strokeWidth={2.5}
                    />
                  )}
                </g>
              );
            })}
            <rect
              x={startX}
              y={y}
              width={wholesCount * wholePx}
              height={barH}
              fill="none"
              stroke="#0F172A"
              strokeWidth={2}
            />
            {spec.showAnswer && (
              <text
                x={startX + wholesCount * wholePx + 18}
                y={y + barH / 2 + 6}
                fill="#0F172A"
                fontSize={18}
                fontWeight={700}
                fontFamily="'IBM Plex Mono', monospace"
              >
                {`${red.n}/${red.d} (${formatRationalDisplay(bar.value)})`}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}
