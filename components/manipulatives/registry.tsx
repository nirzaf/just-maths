import React from 'react';
import type {
  AnswerValue,
  InteractiveManipulativeSpec,
} from '../../lib/curriculum/types';
import { ArrayModel } from './ArrayModel';
import { BaseTenBlocks } from './BaseTenBlocks';
import { ChartCanvas } from './ChartCanvas';
import { ClockFace } from './ClockFace';
import { ColumnCalculation } from './ColumnCalculation';
import { CoordinateGrid } from './CoordinateGrid';
import { DataTable } from './DataTable';
import { FactorGrid } from './FactorGrid';
import { FractionBars } from './FractionBars';
import { HundredGrid } from './HundredGrid';
import { MeasurementScale } from './MeasurementScale';
import { MoneyModel } from './MoneyModel';
import { NumberLine } from './NumberLine';
import { PlaceValueChart } from './PlaceValueChart';
import { PolygonModel } from './PolygonModel';
import { ProtractorModel } from './ProtractorModel';
import { RectilinearShape } from './RectilinearShape';
import { RomanTiles } from './RomanTiles';
import { SequenceStrip } from './SequenceStrip';
import { SolidModel } from './SolidModel';
import { TimetableView } from './TimetableView';
import type {
  ManipulativeKind,
  ManipulativeProps,
  ManipulativeRegistry,
  ManipulativeViewport,
  SpecFor,
} from './types';

export const DEFAULT_MANIPULATIVE_VIEWPORT: ManipulativeViewport = {
  x: 80,
  y: 80,
  width: 1120,
  height: 560,
};

export function createManipulativeRegistry(
  components: ManipulativeRegistry,
): ManipulativeRegistry {
  return components;
}

export const manipulativeRegistry: ManipulativeRegistry =
  createManipulativeRegistry({
    'place-value': PlaceValueChart,
    'number-line': NumberLine,
    'base-ten': BaseTenBlocks,
    column: ColumnCalculation,
    arrays: ArrayModel,
    'factor-grid': FactorGrid,
    'fraction-bars': FractionBars,
    'hundred-grid': HundredGrid,
    measurement: MeasurementScale,
    money: MoneyModel,
    clock: ClockFace,
    timetable: TimetableView,
    rectilinear: RectilinearShape,
    solid: SolidModel,
    polygon: PolygonModel,
    protractor: ProtractorModel,
    coordinates: CoordinateGrid,
    chart: ChartCanvas,
    table: DataTable,
    sequence: SequenceStrip,
    roman: RomanTiles,
  });

export function ManipulativeSvg(props: {
  spec: InteractiveManipulativeSpec;
  response: AnswerValue | null;
  onChange: (response: AnswerValue) => void;
  onSpecChange: (spec: InteractiveManipulativeSpec) => void;
  disabled: boolean;
  idPrefix: string;
  viewport?: ManipulativeViewport;
  reducedMotion: boolean;
  renderMode: 'live' | 'export';
  registry?: ManipulativeRegistry;
}): React.ReactElement {
  return renderManipulativeWithRegistry(
    props.registry ?? manipulativeRegistry,
    props,
  );
}

export function assertValidViewport(viewport: ManipulativeViewport): void {
  if (
    !Number.isFinite(viewport.x) ||
    !Number.isFinite(viewport.y) ||
    !Number.isFinite(viewport.width) ||
    !Number.isFinite(viewport.height) ||
    viewport.width <= 0 ||
    viewport.height <= 0
  ) {
    throw new RangeError(
      'ManipulativeViewport must be finite with positive width and height',
    );
  }
}

export function renderManipulativeWithRegistry(
  registry: ManipulativeRegistry,
  props: {
    spec: InteractiveManipulativeSpec;
    response: AnswerValue | null;
    onChange: (response: AnswerValue) => void;
    onSpecChange: (spec: InteractiveManipulativeSpec) => void;
    disabled: boolean;
    idPrefix: string;
    viewport?: ManipulativeViewport;
    reducedMotion: boolean;
    renderMode: 'live' | 'export';
  },
): React.ReactElement {
  const viewport = props.viewport ?? DEFAULT_MANIPULATIVE_VIEWPORT;
  assertValidViewport(viewport);
  const { spec } = props;

  switch (spec.kind) {
    case 'place-value': {
      const C = registry['place-value'];
      return (
        <C
          {...(props as ManipulativeProps<'place-value'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'number-line': {
      const C = registry['number-line'];
      return (
        <C
          {...(props as ManipulativeProps<'number-line'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'base-ten': {
      const C = registry['base-ten'];
      return (
        <C
          {...(props as ManipulativeProps<'base-ten'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'column': {
      const C = registry['column'];
      return (
        <C
          {...(props as ManipulativeProps<'column'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'arrays': {
      const C = registry['arrays'];
      return (
        <C
          {...(props as ManipulativeProps<'arrays'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'factor-grid': {
      const C = registry['factor-grid'];
      return (
        <C
          {...(props as ManipulativeProps<'factor-grid'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'fraction-bars': {
      const C = registry['fraction-bars'];
      return (
        <C
          {...(props as ManipulativeProps<'fraction-bars'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'hundred-grid': {
      const C = registry['hundred-grid'];
      return (
        <C
          {...(props as ManipulativeProps<'hundred-grid'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'measurement': {
      const C = registry['measurement'];
      return (
        <C
          {...(props as ManipulativeProps<'measurement'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'money': {
      const C = registry['money'];
      return (
        <C
          {...(props as ManipulativeProps<'money'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'clock': {
      const C = registry['clock'];
      return (
        <C
          {...(props as ManipulativeProps<'clock'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'timetable': {
      const C = registry['timetable'];
      return (
        <C
          {...(props as ManipulativeProps<'timetable'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'rectilinear': {
      const C = registry['rectilinear'];
      return (
        <C
          {...(props as ManipulativeProps<'rectilinear'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'solid': {
      const C = registry['solid'];
      return (
        <C
          {...(props as ManipulativeProps<'solid'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'polygon': {
      const C = registry['polygon'];
      return (
        <C
          {...(props as ManipulativeProps<'polygon'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'protractor': {
      const C = registry['protractor'];
      return (
        <C
          {...(props as ManipulativeProps<'protractor'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'coordinates': {
      const C = registry['coordinates'];
      return (
        <C
          {...(props as ManipulativeProps<'coordinates'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'chart': {
      const C = registry['chart'];
      return (
        <C
          {...(props as ManipulativeProps<'chart'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'table': {
      const C = registry['table'];
      return (
        <C
          {...(props as ManipulativeProps<'table'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'sequence': {
      const C = registry['sequence'];
      return (
        <C
          {...(props as ManipulativeProps<'sequence'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
    case 'roman': {
      const C = registry['roman'];
      return (
        <C
          {...(props as ManipulativeProps<'roman'>)}
          spec={spec}
          viewport={viewport}
        />
      );
    }
  }
}

export interface ManipulativeControlsProps {
  spec: InteractiveManipulativeSpec;
  response: AnswerValue | null;
  onChange: (response: AnswerValue) => void;
  onSpecChange: (spec: InteractiveManipulativeSpec) => void;
  disabled: boolean;
}

/**
 * Accessible HTML controls paired with any SVG manipulative so every pointer
 * interaction has a keyboard/numeric equivalent producing identical grading.
 */
export function ManipulativeControls({
  spec,
  response,
  onChange,
  onSpecChange,
  disabled,
}: ManipulativeControlsProps) {
  const canEditSpec = !disabled && spec.mode === 'explore';

  switch (spec.kind) {
    case 'protractor': {
      const currentDeg =
        response?.kind === 'angle'
          ? response.degrees
          : spec.purpose === 'draw'
            ? 0
            : spec.sweepDeg;

      const updateDeg = (next: number) => {
        if (disabled) return;
        const clamped = Math.max(0, Math.min(360, Number(next.toFixed(2))));
        if (spec.mode === 'explore') {
          onSpecChange({ ...spec, sweepDeg: clamped });
        } else {
          onChange({ kind: 'angle', degrees: clamped });
        }
      };

      return (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label className="flex items-center gap-2 font-medium text-slate-700">
            <span>Angle (degrees)</span>
            <input
              type="number"
              min={0}
              max={360}
              step={1}
              value={currentDeg}
              disabled={disabled}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) updateDeg(v);
              }}
              className="w-24 rounded-lg border border-slate-300 px-2 py-1.5 min-h-[44px]"
            />
          </label>
          <button
            type="button"
            disabled={disabled}
            onClick={() => updateDeg(currentDeg - 10)}
            className="min-h-[44px] min-w-[44px] rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-100"
          >
            -10°
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => updateDeg(currentDeg - 1)}
            className="min-h-[44px] min-w-[44px] rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-100"
          >
            -1°
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => updateDeg(currentDeg + 1)}
            className="min-h-[44px] min-w-[44px] rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-100"
          >
            +1°
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => updateDeg(currentDeg + 10)}
            className="min-h-[44px] min-w-[44px] rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-100"
          >
            +10°
          </button>
        </div>
      );
    }

    case 'clock': {
      const m = ((spec.totalMinutes % 1440) + 1440) % 1440;
      const hour = Math.floor(m / 60);
      const min = m % 60;
      return (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium text-slate-700">
            Time: {String(hour).padStart(2, '0')}:{String(min).padStart(2, '0')}
          </span>
          {canEditSpec && (
            <>
              <button
                type="button"
                onClick={() =>
                  onSpecChange({
                    ...spec,
                    totalMinutes: Math.max(0, spec.totalMinutes - 5),
                  })
                }
                className="min-h-[44px] rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-100"
              >
                -5 min
              </button>
              <button
                type="button"
                onClick={() =>
                  onSpecChange({
                    ...spec,
                    totalMinutes: spec.totalMinutes + 5,
                  })
                }
                className="min-h-[44px] rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-100"
              >
                +5 min
              </button>
              <button
                type="button"
                onClick={() =>
                  onSpecChange({
                    ...spec,
                    format: spec.format === '12-hour' ? '24-hour' : '12-hour',
                  })
                }
                className="min-h-[44px] rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-100"
              >
                Toggle 12h/24h
              </button>
            </>
          )}
        </div>
      );
    }

    case 'coordinates': {
      const currentPoints =
        response?.kind === 'points'
          ? response.values
          : spec.points.map((p) => p.point);
      const p0 = currentPoints[0] ?? { x: spec.xMin, y: spec.yMin };
      const updateCoord = (x: number, y: number) => {
        if (disabled) return;
        const nx = Math.max(spec.xMin, Math.min(spec.xMax, x));
        const ny = Math.max(spec.yMin, Math.min(spec.yMax, y));
        if (spec.mode === 'explore') {
          const updated =
            spec.points.length > 0
              ? spec.points.map((pt, idx) =>
                  idx === 0 ? { ...pt, point: { x: nx, y: ny } } : pt,
                )
              : [{ id: 'p1', point: { x: nx, y: ny } }];
          onSpecChange({ ...spec, points: updated });
        } else {
          onChange({
            kind: 'points',
            values: [{ x: nx, y: ny }],
            ordered: true,
          });
        }
      };

      return (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-1.5">
            <span>x</span>
            <input
              type="number"
              min={spec.xMin}
              max={spec.xMax}
              step={1}
              value={p0.x}
              disabled={disabled}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) updateCoord(v, p0.y);
              }}
              className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 min-h-[44px]"
            />
          </label>
          <label className="flex items-center gap-1.5">
            <span>y</span>
            <input
              type="number"
              min={spec.yMin}
              max={spec.yMax}
              step={1}
              value={p0.y}
              disabled={disabled}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) updateCoord(p0.x, v);
              }}
              className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 min-h-[44px]"
            />
          </label>
        </div>
      );
    }

    case 'base-ten': {
      if (!canEditSpec) return null;
      return (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button
            type="button"
            onClick={() => {
              const p = Math.max(1, spec.largestPower);
              if (spec.regroupedPowers.includes(p)) return;
              onSpecChange({
                ...spec,
                regroupedPowers: [...spec.regroupedPowers, p],
              });
            }}
            className="min-h-[44px] rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-100"
          >
            Exchange 10^{spec.largestPower} → 10×10^
            {Math.max(0, spec.largestPower - 1)}
          </button>
          {spec.regroupedPowers.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onSpecChange({
                  ...spec,
                  regroupedPowers: spec.regroupedPowers.slice(0, -1),
                })
              }
              className="min-h-[44px] rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-100"
            >
              Undo exchange
            </button>
          )}
        </div>
      );
    }

    case 'hundred-grid': {
      return (
        <div className="text-sm text-slate-600">
          Shaded cells: {spec.shaded.length} / 100
          {spec.showAnswer ? ` (${spec.shaded.length}%)` : ''}
        </div>
      );
    }

    default:
      return (
        <p className="text-xs text-slate-600">
          {spec.label}: {spec.instructions}
        </p>
      );
  }
}

export type {
  ManipulativeKind,
  ManipulativeProps,
  ManipulativeRegistry,
  ManipulativeViewport,
  SpecFor,
};
