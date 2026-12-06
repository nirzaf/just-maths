import assert from 'node:assert/strict';
import test from 'node:test';

import {
  computeAdditionCarries,
  solveArithmetic,
  solveCommonFactors,
  solveCommonMultiple,
  solveDivision,
  solveEstimate,
  solveFactors,
  solveGroupComparison,
  solveInverse,
  solveMultiples,
  solvePrecedence,
  solvePrime,
  solvePower,
  solveSubtractionCheck,
} from './arithmetic';

test('arithmetic, inverse, estimate, subtractionCheck, and groupComparison', () => {
  assert.deepEqual(
    solveArithmetic({
      op: 'multiply',
      a: { n: 2345, d: 1 },
      b: { n: 23, d: 1 },
    }),
    { kind: 'rational', value: { n: 53_935, d: 1 }, unit: 'none' },
  );
  assert.deepEqual(
    solveInverse({
      op: 'add',
      a: { n: 174, d: 1 },
      b: { n: 0, d: 1 },
      result: { n: 510, d: 1 },
      missing: 'b',
    }),
    { kind: 'rational', value: { n: 336, d: 1 }, unit: 'none' },
  );
  assert.throws(
    () =>
      solveInverse({
        op: 'multiply',
        a: { n: 0, d: 1 },
        b: { n: 0, d: 1 },
        result: { n: 0, d: 1 },
        missing: 'b',
      }),
    RangeError,
  );
  assert.deepEqual(
    solveEstimate({
      op: 'add',
      a: { n: 3481, d: 1 },
      b: { n: 2622, d: 1 },
      roundStep: { n: 100, d: 1 },
    }),
    { kind: 'rational', value: { n: 6100, d: 1 }, unit: 'none' },
  );
  assert.deepEqual(
    solveSubtractionCheck({ minuend: 705, subtrahend: 289, difference: 416 }),
    {
      kind: 'list',
      values: [
        { n: 416, d: 1 },
        { n: 289, d: 1 },
      ],
      ordered: false,
    },
  );
  assert.deepEqual(
    solveGroupComparison({
      first: [
        { n: 235, d: 1 },
        { n: 168, d: 1 },
      ],
      second: [
        { n: 190, d: 1 },
        { n: 176, d: 1 },
      ],
    }),
    {
      kind: 'tuple',
      values: [
        { kind: 'rational', value: { n: 37, d: 1 }, unit: 'none' },
        { kind: 'text', value: 'first' },
      ],
    },
  );
});

test('factors, multiples, primes, powers, division, and precedence', () => {
  const f36 = solveFactors({ value: 36, query: 'pairs' });
  assert.equal(f36.kind, 'pairs');
  if (f36.kind === 'pairs') {
    assert.equal(f36.values.length, 5);
    assert.deepEqual(f36.values[4], [
      { n: 6, d: 1 },
      { n: 6, d: 1 },
    ]);
  }
  assert.deepEqual(solveMultiples({ value: 7, startIndex: 1, count: 5 }), {
    kind: 'list',
    values: [
      { n: 7, d: 1 },
      { n: 14, d: 1 },
      { n: 21, d: 1 },
      { n: 28, d: 1 },
      { n: 35, d: 1 },
    ],
    ordered: true,
  });
  assert.deepEqual(solveCommonFactors({ a: 12, b: 18 }), {
    kind: 'list',
    values: [
      { n: 1, d: 1 },
      { n: 2, d: 1 },
      { n: 3, d: 1 },
      { n: 6, d: 1 },
    ],
    ordered: true,
  });
  assert.deepEqual(solveCommonMultiple({ a: 4, b: 6, ceiling: 36 }), {
    kind: 'list',
    values: [
      { n: 12, d: 1 },
      { n: 24, d: 1 },
      { n: 36, d: 1 },
    ],
    ordered: true,
  });
  assert.deepEqual(solvePrime({ value: 1 }), {
    kind: 'text',
    value: 'neither',
  });
  assert.deepEqual(solvePrime({ value: 2 }), { kind: 'text', value: 'prime' });
  assert.deepEqual(solvePrime({ value: 47 }), { kind: 'text', value: 'prime' });
  assert.deepEqual(solvePrime({ value: 49 }), {
    kind: 'text',
    value: 'composite',
  });
  assert.deepEqual(solvePower({ base: 7, exponent: 2 }), {
    kind: 'rational',
    value: { n: 49, d: 1 },
    unit: 'none',
  });
  assert.deepEqual(solvePower({ base: 3, exponent: 3 }), {
    kind: 'rational',
    value: { n: 27, d: 1 },
    unit: 'none',
  });
  assert.deepEqual(
    solveDivision({ dividend: 941, divisor: 7, interpretation: 'pair' }),
    {
      kind: 'tuple',
      values: [
        { kind: 'rational', value: { n: 134, d: 1 }, unit: 'none' },
        { kind: 'rational', value: { n: 3, d: 1 }, unit: 'none' },
      ],
    },
  );
  assert.deepEqual(
    solveDivision({ dividend: 29, divisor: 4, interpretation: 'round-up' }),
    { kind: 'rational', value: { n: 8, d: 1 }, unit: 'none' },
  );
  assert.deepEqual(
    solveDivision({ dividend: 29, divisor: 4, interpretation: 'round-down' }),
    { kind: 'rational', value: { n: 7, d: 1 }, unit: 'none' },
  );
  assert.deepEqual(
    solvePrecedence({
      operands: [
        { n: 4, d: 1 },
        { n: 3, d: 1 },
        { n: 5, d: 1 },
      ],
      operators: ['add', 'multiply'],
    }),
    { kind: 'rational', value: { n: 19, d: 1 }, unit: 'none' },
  );
  assert.deepEqual(
    solvePrecedence({
      operands: [
        { n: 24, d: 1 },
        { n: 4, d: 1 },
        { n: 2, d: 1 },
      ],
      operators: ['divide', 'multiply'],
    }),
    { kind: 'rational', value: { n: 12, d: 1 }, unit: 'none' },
  );
  assert.deepEqual(computeAdditionCarries([487, 658, 875]), [2, 2, 2]);
  assert.throws(
    () =>
      solveDivision({ dividend: 10, divisor: 0, interpretation: 'quotient' }),
    RangeError,
  );
});
