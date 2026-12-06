import React from 'react';
import type { ManipulativeProps } from './types';

export function ArrayModel({
  spec,
  idPrefix,
  viewport,
}: ManipulativeProps<'arrays'>) {
  const rows = Math.max(0, Math.floor(spec.rows));
  const cols = Math.max(0, Math.floor(spec.columns));
  const rem = Math.max(0, Math.floor(spec.remainder));
  const product = rows * cols;
  const startX = viewport.x + 80;
  const startY = viewport.y + 88;
  const maxW = viewport.width - 260;
  const maxH = viewport.height - 170;

  const isEmpty = rows === 0 || cols === 0;
  const cellW = isEmpty ? 24 : Math.min(34, maxW / Math.max(1, cols));
  const cellH = isEmpty ? 24 : Math.min(34, maxH / Math.max(1, rows));
  const drawCols = Math.min(cols, 24);
  const drawRows = Math.min(rows, 14);

  return (
    <g data-manipulative="arrays">
      <title id={`${idPrefix}-arr-title`}>{spec.label}</title>
      <desc id={`${idPrefix}-arr-desc`}>{spec.instructions}</desc>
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
      {isEmpty ? (
        <g>
          <rect
            x={startX}
            y={startY}
            width={340}
            height={140}
            rx={14}
            fill="#F8FAFC"
            stroke="#94A3B8"
            strokeDasharray="8 6"
            strokeWidth={2}
          />
          <text
            x={startX + 170}
            y={startY + 78}
            textAnchor="middle"
            fill="#475569"
            fontSize={22}
            fontWeight={700}
            fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
          >
            Empty array (0)
          </text>
        </g>
      ) : (
        <g>
          {cols <= 24 && rows <= 14 ? (
            Array.from({ length: drawRows }, (_, r) =>
              Array.from({ length: drawCols }, (_, c) => (
                <rect
                  key={`${r}-${c}`}
                  x={startX + c * cellW}
                  y={startY + r * cellH}
                  width={Math.max(8, cellW - 4)}
                  height={Math.max(8, cellH - 4)}
                  rx={4}
                  fill="#0284C7"
                  opacity={0.85}
                />
              )),
            )
          ) : (
            <g>
              <rect
                x={startX}
                y={startY}
                width={380}
                height={180}
                rx={12}
                fill="#E0F2FE"
                stroke="#0284C7"
                strokeWidth={2.5}
              />
              <text
                x={startX + 190}
                y={startY + 98}
                textAnchor="middle"
                fill="#0369A1"
                fontSize={26}
                fontWeight={800}
                fontFamily="'IBM Plex Mono', monospace"
              >
                {rows} × {cols}
              </text>
            </g>
          )}
          <text
            x={startX}
            y={startY - 14}
            fill="#334155"
            fontSize={16}
            fontWeight={700}
            fontFamily="'IBM Plex Mono', monospace"
          >
            {rows} rows × {cols} columns
          </text>
        </g>
      )}
      {rem > 0 && (
        <g>
          <text
            x={startX}
            y={startY + (isEmpty ? 180 : Math.min(rows, 14) * cellH + 46)}
            fill="#D97706"
            fontSize={16}
            fontWeight={700}
            fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
          >
            Remainder: {rem}
          </text>
          {Array.from({ length: Math.min(rem, 12) }, (_, i) => (
            <circle
              key={i}
              cx={startX + 12 + i * 24}
              cy={startY + (isEmpty ? 208 : Math.min(rows, 14) * cellH + 74)}
              r={8}
              fill="#D97706"
            />
          ))}
        </g>
      )}
      {spec.showAnswer && (
        <text
          x={viewport.x + 24}
          y={viewport.y + viewport.height - 20}
          fill="#0F172A"
          fontSize={20}
          fontWeight={700}
          fontFamily="'IBM Plex Mono', monospace"
        >
          Total: {product + rem} ({rows} × {cols}
          {rem > 0 ? ` + ${rem} remainder` : ''})
        </text>
      )}
    </g>
  );
}
