import React from 'react';
import {
  computeClockHandAngles,
  formatTime12h,
  formatTime24h,
} from '../../lib/math/measurement';
import type { ManipulativeProps } from './types';

export function ClockFace({
  spec,
  idPrefix,
  viewport,
}: ManipulativeProps<'clock'>) {
  const { hourAngleDeg, minuteAngleDeg } = computeClockHandAngles(
    spec.totalMinutes,
  );
  const cx = viewport.x + viewport.width * 0.36;
  const cy = viewport.y + viewport.height * 0.52;
  const r = Math.min(viewport.width, viewport.height) * 0.34;
  const dayOffset = Math.floor(spec.totalMinutes / 1440);

  const clockPoint = (degClockwiseFrom12: number, radius: number) => {
    const rad = ((degClockwiseFrom12 - 90) * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const hourTip = clockPoint(hourAngleDeg, r * 0.52);
  const minuteTip = clockPoint(minuteAngleDeg, r * 0.78);
  const digitalText =
    spec.format === '24-hour'
      ? formatTime24h(spec.totalMinutes)
      : formatTime12h(spec.totalMinutes);

  return (
    <g data-manipulative="clock">
      <title id={`${idPrefix}-clk-title`}>{spec.label}</title>
      <desc id={`${idPrefix}-clk-desc`}>{spec.instructions}</desc>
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
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth={4}
      />
      {Array.from({ length: 60 }, (_, m) => {
        const isHour = m % 5 === 0;
        const p1 = clockPoint(m * 6, r * (isHour ? 0.85 : 0.92));
        const p2 = clockPoint(m * 6, r * 0.96);
        return (
          <line
            key={m}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={isHour ? '#0F172A' : '#94A3B8'}
            strokeWidth={isHour ? 3 : 1.2}
          />
        );
      })}
      {Array.from({ length: 12 }, (_, idx) => {
        const num = idx === 0 ? 12 : idx;
        const pt = clockPoint(idx * 30, r * 0.72);
        return (
          <text
            key={num}
            x={pt.x}
            y={pt.y + 7}
            textAnchor="middle"
            fill="#0F172A"
            fontSize={20}
            fontWeight={700}
            fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
          >
            {num}
          </text>
        );
      })}
      <line
        x1={cx}
        y1={cy}
        x2={hourTip.x}
        y2={hourTip.y}
        stroke="#0F172A"
        strokeWidth={7}
        strokeLinecap="round"
      />
      <line
        x1={cx}
        y1={cy}
        x2={minuteTip.x}
        y2={minuteTip.y}
        stroke="#0284C7"
        strokeWidth={4.5}
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r={7} fill="#0284C7" />
      {(spec.showDigital || spec.showAnswer) && (
        <g>
          <rect
            x={cx + r + 56}
            y={cy - 44}
            width={220}
            height={88}
            rx={14}
            fill="#0F172A"
          />
          <text
            x={cx + r + 166}
            y={cy + 10}
            textAnchor="middle"
            fill="#38BDF8"
            fontSize={32}
            fontWeight={800}
            fontFamily="'IBM Plex Mono', monospace"
          >
            {digitalText}
          </text>
          {dayOffset > 0 && (
            <text
              x={cx + r + 166}
              y={cy + 68}
              textAnchor="middle"
              fill="#D97706"
              fontSize={16}
              fontWeight={700}
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            >
              Day +{dayOffset} (next day)
            </text>
          )}
        </g>
      )}
    </g>
  );
}
