import React from 'react';
import {
  add,
  compare,
  formatRationalDisplay,
  multiply,
  rational,
  rationalToNumber,
  roundToStep,
  subtract,
} from '../../lib/math/rational';
import type { ManipulativeProps } from './types';

export function NumberLine({
  spec,
  idPrefix,
  viewport,
  disabled,
  onChange,
  onSpecChange,
}: ManipulativeProps<'number-line'>) {
  if (compare(spec.min, spec.max) >= 0 || spec.step.n <= 0) {
    throw new RangeError('NumberLine requires min < max and step > 0');
  }
  const padX = 64;
  const left = viewport.x + padX;
  const width = viewport.width - padX * 2;
  const axisY = viewport.y + viewport.height * 0.56;

  const minNum = rationalToNumber(spec.min);
  const maxNum = rationalToNumber(spec.max);
  const span = maxNum - minNum;
  const mapX = (val: { n: number; d: number }) =>
    left + (width * (rationalToNumber(val) - minNum)) / span;

  const valueAtPointer = (clientX: number, svg: SVGSVGElement) => {
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = 0;
    const local = point.matrixTransform(ctm.inverse());
    const ratio = Math.max(0, Math.min(1, (local.x - left) / width));
    const raw = minNum + ratio * span;
    const stepValue = rationalToNumber(spec.step);
    const stepped = minNum + Math.round((raw - minNum) / stepValue) * stepValue;
    return roundToStep(rational(Math.round(stepped * 1000), 1000), spec.step);
  };

  const setPointValue = (index: number, next: { n: number; d: number }) => {
    if (disabled) return;
    if (spec.mode === 'explore') {
      const updated =
        spec.points.length > 0
          ? spec.points.map((pt, currentIndex) =>
              currentIndex === index
                ? {
                    ...pt,
                    value: next,
                    label: pt.label || formatRationalDisplay(next),
                  }
                : pt,
            )
          : [
              {
                id: `p${index + 1}`,
                value: next,
                label: formatRationalDisplay(next),
              },
            ];
      onSpecChange({ ...spec, points: updated });
      return;
    }
    if (spec.points.length <= 1) {
      onChange({ kind: 'rational', value: next, unit: 'none' });
    } else {
      onChange({
        kind: 'list',
        ordered: true,
        values: spec.points.map((pt, currentIndex) =>
          currentIndex === index ? next : pt.value,
        ),
      });
    }
  };

  // Build exact rational ticks (capped at 41 ticks visually so SVG stays crisp)
  const ticks: { value: { n: number; d: number }; x: number }[] = [];
  let cur = spec.min;
  let guard = 0;
  while (compare(cur, spec.max) <= 0 && guard < 200) {
    ticks.push({ value: cur, x: mapX(cur) });
    cur = add(cur, spec.step);
    guard += 1;
  }
  const labelStride = ticks.length > 21 ? Math.ceil(ticks.length / 11) : 1;

  const nudgePoint = (deltaSteps: number) => {
    if (disabled || spec.points.length === 0) return;
    const p0 = spec.points[0];
    const delta = multiply(spec.step, rational(deltaSteps, 1));
    let next = add(p0.value, delta);
    if (compare(next, spec.min) < 0) next = spec.min;
    if (compare(next, spec.max) > 0) next = spec.max;

    setPointValue(0, next);
  };

  const zeroInRange =
    compare(spec.min, { n: 0, d: 1 }) <= 0 &&
    compare(spec.max, { n: 0, d: 1 }) >= 0;

  return (
    <g
      data-manipulative="number-line"
      tabIndex={disabled ? undefined : 0}
      onKeyDown={(e) => {
        if (disabled) return;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          nudgePoint(e.shiftKey ? 10 : 1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          nudgePoint(e.shiftKey ? -10 : -1);
        } else if (e.key === 'Home') {
          e.preventDefault();
          nudgePoint(-10000);
        } else if (e.key === 'End') {
          e.preventDefault();
          nudgePoint(10000);
        }
      }}
    >
      <title id={`${idPrefix}-nl-title`}>{spec.label}</title>
      <desc id={`${idPrefix}-nl-desc`}>{spec.instructions}</desc>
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
      <line
        x1={left}
        y1={axisY}
        x2={left + width}
        y2={axisY}
        stroke="#0F172A"
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      {zeroInRange && (
        <line
          x1={mapX({ n: 0, d: 1 })}
          y1={axisY - 46}
          x2={mapX({ n: 0, d: 1 })}
          y2={axisY + 46}
          stroke="#0284C7"
          strokeWidth={2.5}
          strokeDasharray="6 4"
        />
      )}
      {ticks.map((tick, idx) => {
        const showLabel = idx % labelStride === 0 || idx === ticks.length - 1;
        return (
          <g key={`${tick.value.n}/${tick.value.d}-${idx}`}>
            <line
              x1={tick.x}
              y1={axisY - (showLabel ? 14 : 8)}
              x2={tick.x}
              y2={axisY + (showLabel ? 14 : 8)}
              stroke="#334155"
              strokeWidth={showLabel ? 2.2 : 1.3}
            />
            {showLabel && (
              <text
                x={tick.x}
                y={axisY + 38}
                textAnchor="middle"
                fill="#334155"
                fontSize={16}
                fontWeight={600}
                fontFamily="'IBM Plex Mono', monospace"
              >
                {formatRationalDisplay(tick.value)}
              </text>
            )}
          </g>
        );
      })}
      {spec.points.map((pt, idx) => {
        const px = mapX(pt.value);
        const color = idx === 0 ? '#0284C7' : '#D97706';
        return (
          <g key={pt.id}>
            <circle
              cx={px}
              cy={axisY}
              r={11}
              fill={color}
              stroke="#FFFFFF"
              strokeWidth={3}
              tabIndex={disabled ? undefined : 0}
              role="slider"
              aria-label={`Point ${idx + 1} on number line`}
              aria-valuemin={minNum}
              aria-valuemax={maxNum}
              aria-valuenow={rationalToNumber(pt.value)}
              style={{
                cursor: disabled ? 'default' : 'grab',
                touchAction: 'none',
              }}
              onKeyDown={(event) => {
                if (disabled) return;
                const direction =
                  event.key === 'ArrowRight' || event.key === 'ArrowUp'
                    ? 1
                    : event.key === 'ArrowLeft' || event.key === 'ArrowDown'
                      ? -1
                      : 0;
                if (direction) {
                  event.preventDefault();
                  const delta = multiply(
                    spec.step,
                    rational(direction * (event.shiftKey ? 10 : 1)),
                  );
                  let next = add(pt.value, delta);
                  if (compare(next, spec.min) < 0) next = spec.min;
                  if (compare(next, spec.max) > 0) next = spec.max;
                  setPointValue(idx, next);
                }
              }}
              onPointerDown={(event) => {
                if (disabled) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                const svg = event.currentTarget.ownerSVGElement;
                const next = svg ? valueAtPointer(event.clientX, svg) : null;
                if (next) setPointValue(idx, next);
              }}
              onPointerMove={(event) => {
                if (
                  disabled ||
                  !event.currentTarget.hasPointerCapture(event.pointerId)
                )
                  return;
                const svg = event.currentTarget.ownerSVGElement;
                const next = svg ? valueAtPointer(event.clientX, svg) : null;
                if (next) setPointValue(idx, next);
              }}
              onPointerUp={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId))
                  event.currentTarget.releasePointerCapture(event.pointerId);
              }}
            />
            <rect
              x={px - 44}
              y={axisY - 58}
              width={88}
              height={32}
              rx={8}
              fill={color}
            />
            <text
              x={px}
              y={axisY - 37}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize={15}
              fontWeight={700}
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            >
              {spec.showAnswer
                ? `${pt.label || formatRationalDisplay(pt.value)}`
                : pt.label || 'Point'}
            </text>
          </g>
        );
      })}
      {spec.points.length >= 2 && (
        <path
          d={`M ${mapX(spec.points[0].value)} ${axisY - 12} Q ${(mapX(spec.points[0].value) + mapX(spec.points[1].value)) / 2} ${axisY - 110} ${mapX(spec.points[1].value)} ${axisY - 12}`}
          fill="none"
          stroke="#059669"
          strokeWidth={3}
          strokeDasharray="6 4"
        />
      )}
      {spec.points.length >= 2 && spec.showAnswer && (
        <text
          x={(mapX(spec.points[0].value) + mapX(spec.points[1].value)) / 2}
          y={axisY - 82}
          textAnchor="middle"
          fill="#059669"
          fontSize={18}
          fontWeight={700}
          fontFamily="'IBM Plex Mono', monospace"
        >
          {`Jump: ${formatRationalDisplay(subtract(spec.points[1].value, spec.points[0].value))}`}
        </text>
      )}
    </g>
  );
}
