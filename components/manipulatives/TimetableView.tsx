import React from 'react';
import { formatTime24h } from '../../lib/math/measurement';
import type { ManipulativeProps } from './types';

export function TimetableView({
  spec,
  idPrefix,
  viewport,
  disabled,
  onSpecChange,
}: ManipulativeProps<'timetable'>) {
  const { stops, services } = spec.data;
  const cols = services.length + 1;
  const rows = stops.length + 1;
  const left = viewport.x + 48;
  const top = viewport.y + 72;
  const tableW = viewport.width - 96;
  const colW = tableW / Math.max(1, cols);
  const rowH = Math.min(58, (viewport.height - 120) / Math.max(1, rows));

  return (
    <g data-manipulative="timetable">
      <title id={`${idPrefix}-tt-title`}>{spec.label}</title>
      <desc id={`${idPrefix}-tt-desc`}>
        {spec.instructions} Empty cells marked with an em dash mean the service
        does not stop there.
      </desc>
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
      <rect x={left} y={top} width={tableW} height={rowH} fill="#E2E8F0" />
      <text
        x={left + 16}
        y={top + rowH / 2 + 6}
        fill="#0F172A"
        fontSize={16}
        fontWeight={800}
        fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
      >
        Stop
      </text>
      {services.map((svc, si) => {
        const x = left + (si + 1) * colW;
        const highlighted = spec.highlightedServiceId === svc.id;
        return (
          <g
            key={svc.id}
            onClick={() => {
              if (!disabled && spec.mode === 'explore') {
                onSpecChange({ ...spec, highlightedServiceId: svc.id });
              }
            }}
          >
            <rect
              x={x}
              y={top}
              width={colW}
              height={rowH}
              fill={highlighted ? '#0284C7' : '#E2E8F0'}
              stroke="#CBD5E1"
            />
            <text
              x={x + colW / 2}
              y={top + rowH / 2 + 6}
              textAnchor="middle"
              fill={highlighted ? '#FFFFFF' : '#0F172A'}
              fontSize={16}
              fontWeight={800}
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            >
              Service {svc.id}
            </text>
          </g>
        );
      })}
      {stops.map((stop, ri) => {
        const y = top + (ri + 1) * rowH;
        return (
          <g key={stop}>
            <rect
              x={left}
              y={y}
              width={colW}
              height={rowH}
              fill="#F8FAFC"
              stroke="#CBD5E1"
            />
            <text
              x={left + 16}
              y={y + rowH / 2 + 6}
              fill="#0F172A"
              fontSize={15}
              fontWeight={700}
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            >
              {stop}
            </text>
            {services.map((svc, si) => {
              const x = left + (si + 1) * colW;
              const min = svc.minutes[ri];
              const highlighted = spec.highlightedServiceId === svc.id;
              return (
                <g key={svc.id}>
                  <rect
                    x={x}
                    y={y}
                    width={colW}
                    height={rowH}
                    fill={highlighted ? '#E0F2FE' : '#FFFFFF'}
                    stroke="#CBD5E1"
                  />
                  <text
                    x={x + colW / 2}
                    y={y + rowH / 2 + 6}
                    textAnchor="middle"
                    fill={min === null ? '#64748B' : '#0F172A'}
                    fontSize={16}
                    fontWeight={600}
                    fontFamily="'IBM Plex Mono', monospace"
                    aria-label={
                      min === null
                        ? `${svc.id} at ${stop}: does not stop`
                        : undefined
                    }
                  >
                    {min === null ? '—' : formatTime24h(min)}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}
