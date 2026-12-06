import React from 'react';
import { validateSimplePolygon } from '../../lib/math/geometry';
import type { ManipulativeProps } from './types';

export function PolygonModel({
  spec,
  idPrefix,
  viewport,
}: ManipulativeProps<'polygon'>) {
  const pts = validateSimplePolygon(spec.vertices);
  const minX = Math.min(...pts.map((p) => p.x));
  const maxX = Math.max(...pts.map((p) => p.x));
  const minY = Math.min(...pts.map((p) => p.y));
  const maxY = Math.max(...pts.map((p) => p.y));
  const scale = Math.min(
    (viewport.width - 240) / Math.max(1, maxX - minX),
    (viewport.height - 160) / Math.max(1, maxY - minY),
  );
  const ox = viewport.x + (viewport.width - (maxX - minX) * scale) / 2;
  const oy = viewport.y + (viewport.height - (maxY - minY) * scale) / 2;

  const mapX = (x: number) => ox + (x - minX) * scale;
  const mapY = (y: number) => oy + (maxY - y) * scale;

  const mapped = pts.map((p) => ({ x: mapX(p.x), y: mapY(p.y) }));

  return (
    <g data-manipulative="polygon">
      <title id={`${idPrefix}-poly-title`}>{spec.label}</title>
      <desc id={`${idPrefix}-poly-desc`}>{spec.instructions}</desc>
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
      <polygon
        points={mapped.map((p) => `${p.x},${p.y}`).join(' ')}
        fill="#0284C7"
        fillOpacity={0.14}
        stroke="#0F172A"
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      {mapped.map((p, i) => {
        const next = mapped[(i + 1) % mapped.length];
        const prev = mapped[(i - 1 + mapped.length) % mapped.length];
        const v1 = { x: next.x - p.x, y: next.y - p.y };
        const v2 = { x: prev.x - p.x, y: prev.y - p.y };
        const dot = v1.x * v2.x + v1.y * v2.y;
        const len1 = Math.hypot(v1.x, v1.y);
        const len2 = Math.hypot(v2.x, v2.y);
        const isRight =
          len1 > 0 && len2 > 0 && Math.abs(dot) / (len1 * len2) < 1e-6;
        const sideLen = Math.hypot(
          pts[(i + 1) % pts.length].x - pts[i].x,
          pts[(i + 1) % pts.length].y - pts[i].y,
        );

        return (
          <g key={i}>
            {spec.showAngleMarks && isRight && len1 > 20 && len2 > 20 && (
              <path
                d={`M ${p.x + (v1.x / len1) * 16} ${p.y + (v1.y / len1) * 16} L ${p.x + (v1.x / len1) * 16 + (v2.x / len2) * 16} ${p.y + (v1.y / len1) * 16 + (v2.y / len2) * 16} L ${p.x + (v2.x / len2) * 16} ${p.y + (v2.y / len2) * 16}`}
                fill="none"
                stroke="#059669"
                strokeWidth={2.2}
              />
            )}
            <circle cx={p.x} cy={p.y} r={5.5} fill="#0284C7" />
            {spec.labels[i] && (
              <text
                x={p.x - 14}
                y={p.y - 12}
                fill="#0F172A"
                fontSize={16}
                fontWeight={800}
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                {spec.labels[i]}
              </text>
            )}
            {spec.showSideLengths && (
              <text
                x={(p.x + next.x) / 2}
                y={(p.y + next.y) / 2 - 8}
                textAnchor="middle"
                fill="#334155"
                fontSize={14}
                fontWeight={700}
                fontFamily="'IBM Plex Mono', monospace"
              >
                {Number(sideLen.toFixed(2))}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}
