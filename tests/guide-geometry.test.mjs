import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers.mjs';

const { levelCm, outlineAt, GUIDE_FRAME } = await load('body/guideGeometry');
const { GUIDES } = await load('body/guide');
const { GUIDE_HEIGHT_CM } = await load('body/guideProfile');

for (const model of ['female', 'male']) {
  test(`${model}: guide levels turn into increasing heights inside the body`, () => {
    const H = GUIDE_HEIGHT_CM[model];
    let last = -1;
    for (const level of [0, 0.04, 0.19, 0.285, 0.385, 0.47, 0.5, 0.56, 0.62, 0.685, 0.72, 0.8, 0.857, 1]) {
      const y = levelCm(model, 'torso', level);
      assert.ok(y > last && y <= H + 1e-6, `level ${level} -> ${y}`);
      last = y;
    }
    assert.ok(GUIDE_FRAME.top > H && GUIDE_FRAME.floor < 0, 'the whole body fits in the picture frame');
  });

  test(`${model}: the tape of every guide lands on the right part of the body`, () => {
    const width = (guide, view) => {
      const { tape } = guide.illustration;
      return outlineAt(model, view, tape.part, levelCm(model, tape.part, tape.level))?.w;
    };
    const by = Object.fromEntries(GUIDES.map((g) => [g.id, g]));
    // plausible widths (cm) seen from the front: a tape across a limb is not as wide as the body, and the chest is not as wide as the arms
    const limits = { waist: [20, 42], hips: [24, 46], chest: [24, 42], arm: [5, 12], thigh: [8, 22], calf: [5, 14], neck: [8, 16] };
    for (const [id, [lo, hi]] of Object.entries(limits)) {
      const w = width(by[id], by[id].illustration.views[0]);
      assert.ok(w >= lo && w <= hi, `${id}: ${w} cm is outside ${lo}-${hi}`);
    }
  });
}

test('above the head and below the floor there is no outline', () => {
  assert.equal(outlineAt('female', 'front', 'torso', 400), null);
});

test('the right side of the body is on the left of the picture from the front, and on the right from the back', () => {
  const y = levelCm('female', 'legR', 0.385);
  assert.ok(outlineAt('female', 'front', 'legR', y).x < 0);
  assert.ok(outlineAt('female', 'back', 'legR', y).x > 0);
  assert.ok(outlineAt('female', 'front', 'legL', y).x > 0);
});
