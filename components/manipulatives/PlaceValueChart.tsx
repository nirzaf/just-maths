import React from 'react';
import {
  formatRationalDisplay,
  rational,
  reduceRational,
  terminatingDecimalPlaces,
} from '../../lib/math/rational';
import type { ManipulativeProps } from './types';

const PLACE_NAMES: Readonly<Record<number, string>> = {
  6: '1,000,000s',
  5: '100,000s',
  4: '10,000s',
  3: '1,000s',
  2: '100s',
  1: '10s',
  0: '1s',
  [-1]: '0.1s',
  [-2]: '0.01s',
  [-3]: '0.001s',
};

function digitAtExponent(
  value: { n: number; d: number },
  exponent: number,
): number {
  const red = reduceRational(value);
  const places = terminatingDecimalPlaces(red, 3);
  if (places === null) return 0;
  const scaled = (BigInt(Math.abs(red.n)) * 1000n) / BigInt(red.d);
  const idx = exponent + 3;
  if (idx < 0) return 0;
  return Number((scaled / 10n ** BigInt(idx)) % 10n);
}

export function PlaceValueChart({
  spec,
  idPrefix,
  viewport,
  disabled,
  onSpecChange,
  renderMode,
}: ManipulativeProps<'place-value'>) {
  const cols = [...spec.columns].sort((a, b) => b - a);
  const count = Math.max(cols.length, 1);
  const padX = 24;
  const usableW = viewport.width - padX * 2;
  const colW = usableW / count;
  const boxH = Math.min(220, viewport.height * 0.52);
  const startY = viewport.y + 72;

  const swapDigits = (firstExponent: number, secondExponent: number) => {
    const red = reduceRational(spec.value);
    const scaledAbs = (BigInt(Math.abs(red.n)) * 1000n) / BigInt(red.d);
    const firstPlace = firstExponent + 3;
    const secondPlace = secondExponent + 3;
    if (firstPlace < 0 || secondPlace < 0 || firstPlace > 9 || secondPlace > 9)
      return;
    const firstUnit = 10n ** BigInt(firstPlace);
    const secondUnit = 10n ** BigInt(secondPlace);
    const firstDigit = Number((scaledAbs / firstUnit) % 10n);
    const secondDigit = Number((scaledAbs / secondUnit) % 10n);
    const updatedAbs =
      scaledAbs +
      BigInt(secondDigit - firstDigit) * firstUnit +
      BigInt(firstDigit - secondDigit) * secondUnit;
    const sign = red.n < 0 ? -1 : 1;
    onSpecChange({
      ...spec,
      value: rational(Number(updatedAbs) * sign, 1000),
      highlightedExponent: secondExponent,
    });
  };

  const selectColumn = (exponent: number) => {
    if (disabled || spec.mode !== 'explore') return;
    if (
      spec.highlightedExponent !== null &&
      spec.highlightedExponent !== exponent
    ) {
      swapDigits(spec.highlightedExponent, exponent);
    } else {
      onSpecChange({ ...spec, highlightedExponent: exponent });
    }
  };

  return (
    <g data-manipulative="place-value">
      <title id={`${idPrefix}-pv-title`}>{spec.label}</title>
      <desc id={`${idPrefix}-pv-desc`}>{spec.instructions}</desc>
      <text
        x={viewport.x + padX}
        y={viewport.y + 34}
        fill="#0F172A"
        fontSize={22}
        fontWeight={700}
        fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
      >
        {spec.label}
      </text>
      {cols.map((exp, idx) => {
        const cx = viewport.x + padX + idx * colW;
        const digit = digitAtExponent(spec.value, exp);
        const isHighlighted = spec.highlightedExponent === exp;
        const contribution =
          digit === 0
            ? '0'
            : exp >= 0
              ? String(digit * Math.pow(10, exp))
              : formatRationalDisplay({
                  n: digit,
                  d: Math.pow(10, -exp),
                });

        return (
          <g
            key={exp}
            role={spec.mode === 'explore' ? 'button' : undefined}
            aria-label={
              spec.mode === 'explore'
                ? `${PLACE_NAMES[exp] ?? `10 to the power ${exp}`} digit ${digit}; select or swap place`
                : undefined
            }
            tabIndex={spec.mode === 'explore' && !disabled ? 0 : undefined}
            onClick={() => selectColumn(exp)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                selectColumn(exp);
              }
            }}
            style={
              renderMode === 'live' && spec.mode === 'explore'
                ? { cursor: 'pointer' }
                : undefined
            }
          >
            <rect
              x={cx + 4}
              y={startY}
              width={Math.max(20, colW - 8)}
              height={boxH}
              rx={12}
              fill={isHighlighted ? '#E0F2FE' : '#FFFFFF'}
              stroke={isHighlighted ? '#0284C7' : '#CBD5E1'}
              strokeWidth={isHighlighted ? 3 : 1.5}
            />
            <rect
              x={cx + 4}
              y={startY}
              width={Math.max(20, colW - 8)}
              height={46}
              rx={10}
              fill={isHighlighted ? '#0284C7' : '#F1F5F9'}
            />
            <text
              x={cx + colW / 2}
              y={startY + 29}
              textAnchor="middle"
              fill={isHighlighted ? '#FFFFFF' : '#334155'}
              fontSize={Math.min(16, colW * 0.16)}
              fontWeight={700}
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            >
              {PLACE_NAMES[exp] ?? `10^${exp}`}
            </text>
            <text
              x={cx + colW / 2}
              y={startY + 126}
              textAnchor="middle"
              fill="#0F172A"
              fontSize={Math.min(54, colW * 0.48)}
              fontWeight={800}
              fontFamily="'IBM Plex Mono', monospace"
            >
              {digit}
            </text>
            {spec.showAnswer && (
              <text
                x={cx + colW / 2}
                y={startY + boxH - 22}
                textAnchor="middle"
                fill={isHighlighted ? '#0369A1' : '#64748B'}
                fontSize={16}
                fontWeight={600}
                fontFamily="'IBM Plex Mono', monospace"
              >
                {contribution}
              </text>
            )}
            {exp === 0 && cols[idx + 1] === -1 && (
              <circle cx={cx + colW} cy={startY + 124} r={7} fill="#0284C7" />
            )}
          </g>
        );
      })}
      {spec.showAnswer && (
        <text
          x={viewport.x + padX}
          y={startY + boxH + 46}
          fill="#334155"
          fontSize={20}
          fontWeight={600}
          fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
        >
          Value: {formatRationalDisplay(spec.value)}
        </text>
      )}
    </g>
  );
}
