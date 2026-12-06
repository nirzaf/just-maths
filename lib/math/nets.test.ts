import assert from 'node:assert/strict';
import test from 'node:test';

import {
  foldCubeCells,
  NET_TEMPLATES,
  netSurfaceArea,
  oppositeFace,
  solveNet,
  validateNet,
} from './nets';

test('net templates have valid reversed hinges, surface areas, and mesh correspondences', () => {
  assert.equal(validateNet(NET_TEMPLATES['cube-cross']), true);
  assert.equal(validateNet(NET_TEMPLATES['cuboid-2x3x4']), true);
  assert.equal(validateNet(NET_TEMPLATES['triangular-prism-345-l2']), true);

  assert.equal(netSurfaceArea(NET_TEMPLATES['cube-cross']), 6);
  assert.equal(netSurfaceArea(NET_TEMPLATES['cuboid-2x3x4']), 52);
  assert.equal(netSurfaceArea(NET_TEMPLATES['triangular-prism-345-l2']), 36);

  const totalHinges =
    NET_TEMPLATES['cube-cross'].hinges.length +
    NET_TEMPLATES['cuboid-2x3x4'].hinges.length +
    NET_TEMPLATES['triangular-prism-345-l2'].hinges.length;
  assert.equal(totalHinges, 14);
});

test('cube net folding validates cross, rejects 2x3, preserves under rotation/translation, and finds opposite faces', () => {
  const cross = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 2, y: 0 },
    { x: 3, y: 0 },
    { x: 1, y: 1 },
    { x: 1, y: -1 },
  ];
  assert.equal(foldCubeCells(cross).valid, true);

  // Rotate 90 deg and translate by (3, 4)
  const rotatedTranslated = cross.map((p) => ({ x: -p.y + 3, y: p.x + 4 }));
  assert.equal(foldCubeCells(rotatedTranslated).valid, true);

  const twoByThree = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 2, y: 0 },
    { x: 0, y: 1 },
    { x: 1, y: 1 },
    { x: 2, y: 1 },
  ];
  assert.equal(foldCubeCells(twoByThree).valid, false);

  // Disconnected and duplicate cells rejected
  assert.equal(
    foldCubeCells([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 3, y: 0 },
      { x: 1, y: 1 },
      { x: 10, y: 10 },
    ]).valid,
    false,
  );
  assert.equal(
    foldCubeCells([
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 1, y: 1 },
      { x: 1, y: -1 },
    ]).valid,
    false,
  );

  assert.equal(oppositeFace('cube-cross', 'A'), 'C');
  assert.equal(oppositeFace('cube-cross', 'B'), 'D');
  assert.equal(oppositeFace('cube-cross', 'E'), 'F');

  assert.deepEqual(
    solveNet({
      shape: 'triangular-prism',
      templateId: 'triangular-prism-345-l2',
      cells: [],
      query: 'solid',
      targetFaceId: '',
    }),
    { kind: 'text', value: 'triangular-prism' },
  );
});
