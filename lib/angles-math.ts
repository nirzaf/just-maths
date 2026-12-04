export type AngleCategory =
  | 'zero'
  | 'acute'
  | 'right'
  | 'obtuse'
  | 'straight'
  | 'reflex'
  | 'full';

export interface AngleClassification {
  category: AngleCategory;
  name: string;
  rangeLabel: string;
  color: string;
  fill: string;
  realLifeExample: string;
  shortRule: string;
}

export interface Point2D {
  x: number;
  y: number;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function clamp01(val: number): number {
  return clamp(val, 0, 1);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function segmentProgress(
  localTime: number,
  startSec: number,
  endSec: number
): number {
  if (endSec <= startSec) return localTime >= startSec ? 1 : 0;
  return clamp01((localTime - startSec) / (endSec - startSec));
}

/**
 * Classifies an angle measured in degrees (0° to 360°) into one of the
 * 7 primary Grade 5 angle types.
 */
export function classifyAngle(degrees: number): AngleClassification {
  const normalized = Number(clamp(degrees, 0, 360).toFixed(4));

  if (normalized === 0) {
    return {
      category: 'zero',
      name: 'Zero angle',
      rangeLabel: 'Exactly 0°',
      color: '#475569',
      fill: 'rgba(71, 85, 105, 0.14)',
      realLifeExample: 'Closed scissors or clock hands at 12:00',
      shortRule: 'No turn between the two rays',
    };
  }
  if (normalized < 90) {
    return {
      category: 'acute',
      name: 'Acute angle',
      rangeLabel: 'Greater than 0° and less than 90°',
      color: '#0284C7',
      fill: 'rgba(2, 132, 199, 0.18)',
      realLifeExample: 'Slice of pizza or slightly opened scissors',
      shortRule: 'Smaller than a square corner (90°)',
    };
  }
  if (normalized === 90) {
    return {
      category: 'right',
      name: 'Right angle',
      rangeLabel: 'Exactly 90°',
      color: '#059669',
      fill: 'rgba(5, 150, 105, 0.18)',
      realLifeExample: 'Corner of a book or window frame',
      shortRule: 'Quarter turn marked with a small square',
    };
  }
  if (normalized < 180) {
    return {
      category: 'obtuse',
      name: 'Obtuse angle',
      rangeLabel: 'Greater than 90° and less than 180°',
      color: '#D97706',
      fill: 'rgba(217, 119, 6, 0.18)',
      realLifeExample: 'Open laptop screen or reclining chair',
      shortRule: 'Wider than 90°, smaller than a straight line',
    };
  }
  if (normalized === 180) {
    return {
      category: 'straight',
      name: 'Straight angle',
      rangeLabel: 'Exactly 180°',
      color: '#7C3AED',
      fill: 'rgba(124, 58, 237, 0.16)',
      realLifeExample: 'Straight ruler edge or clock hands at 6:00',
      shortRule: 'Half turn forming a straight line',
    };
  }
  if (normalized < 360) {
    return {
      category: 'reflex',
      name: 'Reflex angle',
      rangeLabel: 'Greater than 180° and less than 360°',
      color: '#E11D48',
      fill: 'rgba(225, 29, 72, 0.15)',
      realLifeExample: 'Wide-open door swung past straight or remaining pie',
      shortRule: 'More than half a turn, less than a full circle',
    };
  }
  return {
    category: 'full',
    name: 'Full turn',
    rangeLabel: 'Exactly 360°',
    color: '#0D9488',
    fill: 'rgba(13, 148, 136, 0.16)',
    realLifeExample: 'Minute hand completing one full hour around a clock',
    shortRule: 'One complete rotation back to the start',
  };
}

/**
 * Converts mathematical polar coordinates (0° right, increasing counter-clockwise)
 * into SVG screen coordinates (+x right, +y down).
 */
export function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleDeg: number
): Point2D {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((cx + radius * Math.cos(rad)).toFixed(3)),
    y: Number((cy - radius * Math.sin(rad)).toFixed(3)),
  };
}

/**
 * Generates an SVG path for an angle arc (stroke-only).
 * Positive sweepDeg goes counter-clockwise (right-pointing base -> inner scale).
 * Negative sweepDeg goes clockwise (left-pointing base -> outer scale).
 */
export function describeAngleArc(
  cx: number,
  cy: number,
  radius: number,
  startDeg: number,
  sweepDeg: number
): string {
  const absSweep = Math.abs(sweepDeg);
  if (absSweep < 0.01) return '';

  if (absSweep >= 359.99) {
    const start = polarToCartesian(cx, cy, radius, startDeg);
    const mid = polarToCartesian(cx, cy, radius, startDeg + 180);
    const sweepFlag = sweepDeg >= 0 ? 0 : 1;
    return [
      `M ${start.x} ${start.y}`,
      `A ${radius} ${radius} 0 1 ${sweepFlag} ${mid.x} ${mid.y}`,
      `A ${radius} ${radius} 0 1 ${sweepFlag} ${start.x} ${start.y}`,
    ].join(' ');
  }

  const endDeg = startDeg + sweepDeg;
  const start = polarToCartesian(cx, cy, radius, startDeg);
  const end = polarToCartesian(cx, cy, radius, endDeg);
  const largeArcFlag = absSweep > 180 ? 1 : 0;
  const sweepFlag = sweepDeg >= 0 ? 0 : 1;

  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} ${sweepFlag} ${end.x} ${end.y}`;
}

/**
 * Generates an SVG path for a filled angle wedge/sector from vertex (cx, cy).
 */
export function describeAngleSector(
  cx: number,
  cy: number,
  radius: number,
  startDeg: number,
  sweepDeg: number
): string {
  const absSweep = Math.abs(sweepDeg);
  if (absSweep < 0.01) return '';

  if (absSweep >= 359.99) {
    const start = polarToCartesian(cx, cy, radius, startDeg);
    const mid = polarToCartesian(cx, cy, radius, startDeg + 180);
    const sweepFlag = sweepDeg >= 0 ? 0 : 1;
    return [
      `M ${start.x} ${start.y}`,
      `A ${radius} ${radius} 0 1 ${sweepFlag} ${mid.x} ${mid.y}`,
      `A ${radius} ${radius} 0 1 ${sweepFlag} ${start.x} ${start.y}`,
      'Z',
    ].join(' ');
  }

  const endDeg = startDeg + sweepDeg;
  const start = polarToCartesian(cx, cy, radius, startDeg);
  const end = polarToCartesian(cx, cy, radius, endDeg);
  const largeArcFlag = absSweep > 180 ? 1 : 0;
  const sweepFlag = sweepDeg >= 0 ? 0 : 1;

  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} ${sweepFlag} ${end.x} ${end.y} Z`;
}

/**
 * Generates an SVG path for the standard perpendicular square marking a 90° right angle.
 */
export function describeRightAngleSquare(
  cx: number,
  cy: number,
  size: number,
  startDeg: number = 0,
  direction: 1 | -1 = 1
): string {
  const p1 = polarToCartesian(cx, cy, size, startDeg);
  const p3 = polarToCartesian(cx, cy, size, startDeg + 90 * direction);
  const corner = {
    x: Number((p1.x + (p3.x - cx)).toFixed(3)),
    y: Number((p1.y + (p3.y - cy)).toFixed(3)),
  };
  return `M ${p1.x} ${p1.y} L ${corner.x} ${corner.y} L ${p3.x} ${p3.y}`;
}

/**
 * Calculates the reflex angle from its complementary smaller interior angle.
 * Example: 360° - 110° = 250°.
 */
export function calculateReflexAngle(smallerAngleDeg: number): number {
  const clamped = clamp(smallerAngleDeg, 1, 179);
  return Number((360 - clamped).toFixed(2));
}

export interface ProtractorScaleGuide {
  scale: 'inner' | 'outer';
  zeroSide: 'right' | 'left';
  directionLabel: string;
  explanation: string;
}

/**
 * Determines which protractor scale starts at 0° based on the starting arm direction.
 * - Starting arm pointing right -> Inner scale (0° on the right, reading counter-clockwise).
 * - Starting arm pointing left  -> Outer scale (0° on the left, reading clockwise).
 */
export function determineProtractorScale(
  startingArmDirection: 'right' | 'left'
): ProtractorScaleGuide {
  if (startingArmDirection === 'right') {
    return {
      scale: 'inner',
      zeroSide: 'right',
      directionLabel: 'Inner scale (0° on the right)',
      explanation:
        'Because the starting arm points right, follow the inner scale beginning at 0° on the right and count counter-clockwise.',
    };
  }
  return {
    scale: 'outer',
    zeroSide: 'left',
    directionLabel: 'Outer scale (0° on the left)',
    explanation:
      'Because the starting arm points left, follow the outer scale beginning at 0° on the left and count clockwise.',
    };
}

export interface DrawingEvaluation {
  isAccurate: boolean;
  errorDeg: number;
  feedback: string;
}

/**
 * Evaluates a student's drawn angle against a target angle within a degree tolerance.
 */
export function evaluateDrawnAngle(
  targetDeg: number,
  drawnDeg: number,
  toleranceDeg: number = 3
): DrawingEvaluation {
  const errorDeg = Math.abs(Math.round(drawnDeg) - Math.round(targetDeg));
  if (errorDeg === 0) {
    return {
      isAccurate: true,
      errorDeg: 0,
      feedback: `Spot on! Your angle measures exactly ${Math.round(targetDeg)}°.`,
    };
  }
  if (errorDeg <= toleranceDeg) {
    return {
      isAccurate: true,
      errorDeg,
      feedback: `Great precision! ${Math.round(drawnDeg)}° is within ${errorDeg}° of the ${Math.round(targetDeg)}° target.`,
    };
  }
  const directionHint = drawnDeg < targetDeg ? 'wider (larger)' : 'narrower (smaller)';
  return {
    isAccurate: false,
    errorDeg,
    feedback: `Your angle is ${Math.round(drawnDeg)}°, which is ${errorDeg}° off. Try rotating the ray ${directionHint} to reach ${Math.round(targetDeg)}°.`,
  };
}
