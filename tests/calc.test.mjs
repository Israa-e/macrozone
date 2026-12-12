import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers.mjs';

const calc = await load('health/calc');
const { bmr, tdee, planCalories, suggestMacros, macroCalories, macroGap, isMacroConsistent, fitCarbs, validateBody, ACTIVITY_MULTIPLIER, bmi } = calc;

const F = { sex: 'female', age: 30, weightKg: 60, heightCm: 165 };
const M = { sex: 'male', age: 30, weightKg: 80, heightCm: 180 };

test('BMR, female: 10w + 6.25h - 5a - 161', () => {
  assert.equal(bmr(F), 10 * 60 + 6.25 * 165 - 5 * 30 - 161); // 1320.25
  assert.equal(bmr(F), 1320.25);
  assert.equal(bmr({ sex: 'female', age: 25, weightKg: 50, heightCm: 160 }), 1214);
});

test('BMR, male: 10w + 6.25h - 5a + 5', () => {
  assert.equal(bmr(M), 1780);
  assert.equal(bmr({ sex: 'male', age: 45, weightKg: 95, heightCm: 185 }), 1886.25);
});

test('same body, male is exactly 166 kcal higher than female (+5 vs -161)', () => {
  assert.equal(bmr({ ...F, sex: 'male' }) - bmr(F), 166);
});

test('activity multipliers are the specified values', () => {
  assert.deepEqual(ACTIVITY_MULTIPLIER, { sedentary: 1.2, light: 1.375, moderate: 1.55, very: 1.725, extra: 1.9 });
});

test('TDEE = BMR x multiplier for every activity level', () => {
  for (const [level, mult] of Object.entries(ACTIVITY_MULTIPLIER)) {
    assert.ok(Math.abs(tdee(F, level) - 1320.25 * mult) < 1e-9, level);
  }
  assert.ok(Math.abs(tdee(F, 'sedentary') - 1584.3) < 1e-9);
  assert.ok(Math.abs(tdee(F, 'extra') - 2508.475) < 1e-9);
});

test('plan reports BMR, maintenance and goal calories separately', () => {
  const p = planCalories(M, 'moderate', 'maintain');
  assert.equal(p.bmr, 1780);
  assert.equal(p.maintenance, 2759); // 1780 x 1.55
  assert.equal(p.target, 2759);
  assert.equal(p.status, 'ok');
  assert.equal(p.deltaPerDay, 0);
});

test('weight loss: moderate deficit (20% of maintenance, capped at 500 kcal)', () => {
  const f = planCalories(F, 'moderate', 'lose'); // maintenance 2046, 20% = 409
  assert.equal(f.maintenance, 2046);
  assert.equal(f.target, 1637);
  assert.equal(f.status, 'ok');
  assert.equal(f.weeklyKg, -0.37);
  const m = planCalories(M, 'moderate', 'lose'); // 20% would be 552 -> capped at 500
  assert.equal(m.maintenance - m.target, 500);
});

test('weight gain: small surplus (10% of maintenance, capped at 300 kcal)', () => {
  const m = planCalories(M, 'moderate', 'gain'); // 10% = 276
  assert.equal(m.target, 3035);
  assert.equal(m.target - m.maintenance, 276);
  const big = planCalories({ ...M, weightKg: 90 }, 'extra', 'gain'); // 10% well over 300
  assert.equal(big.target - big.maintenance, 300);
  assert.ok(m.weeklyKg > 0 && m.weeklyKg < 0.5);
});

test('safety: loss target is never below the calorie floor and BMR', () => {
  const p = planCalories({ sex: 'female', age: 25, weightKg: 50, heightCm: 160 }, 'sedentary', 'lose');
  assert.equal(p.status, 'limited');
  assert.equal(p.reason, 'floor_applied');
  assert.equal(p.target, 1214); // BMR 1214 > 1200 floor
  assert.ok(p.maintenance - p.target >= 100);
});

test('safety: when the floor leaves no real deficit, loss is NOT recommended and target stays at maintenance', () => {
  const p = planCalories({ sex: 'female', age: 60, weightKg: 45, heightCm: 150 }, 'sedentary', 'lose');
  assert.equal(p.status, 'not_recommended');
  assert.equal(p.reason, 'floor_blocks');
  assert.equal(p.target, p.maintenance);
});

test('safety: no weight-loss target for an underweight BMI; no gain target for a very high BMI', () => {
  const under = planCalories({ sex: 'female', age: 30, weightKg: 40, heightCm: 165 }, 'light', 'lose');
  assert.ok(bmi(40, 165) < 18.5);
  assert.deepEqual([under.status, under.reason, under.target === under.maintenance], ['not_recommended', 'underweight', true]);
  const high = planCalories({ sex: 'male', age: 30, weightKg: 130, heightCm: 175 }, 'light', 'gain');
  assert.deepEqual([high.status, high.reason, high.target === high.maintenance], ['not_recommended', 'bmi_high', true]);
});

test('safety: deficit never exceeds 500 and surplus never exceeds 300 across many bodies', () => {
  for (const sex of ['female', 'male'])
    for (const activity of Object.keys(ACTIVITY_MULTIPLIER))
      for (const weightKg of [55, 70, 90, 120])
        for (const age of [20, 35, 60]) {
          const b = { sex, age, weightKg, heightCm: 170 };
          const l = planCalories(b, activity, 'lose');
          const g = planCalories(b, activity, 'gain');
          assert.ok(l.maintenance - l.target <= 500, `lose ${sex} ${activity} ${weightKg}`);
          assert.ok(l.target <= l.maintenance, 'loss target never above maintenance');
          assert.ok(g.target - g.maintenance <= 300 && g.target >= g.maintenance, `gain ${sex} ${activity} ${weightKg}`);
          if (l.status !== 'not_recommended') assert.ok(l.target >= Math.max(sex === 'female' ? 1200 : 1500, l.bmr), 'floor');
        }
});

test('input validation: required, ranges and under-18 refusal', () => {
  assert.deepEqual(validateBody(M), {});
  assert.deepEqual(validateBody({ sex: 'male' }), { age: 'required', weightKg: 'required', heightCm: 'required' });
  assert.equal(validateBody({ ...M, age: 17 }).age, 'underage');
  assert.equal(validateBody({ ...M, age: 101 }).age, 'range');
  assert.equal(validateBody({ ...M, weightKg: 29 }).weightKg, 'range');
  assert.equal(validateBody({ ...M, heightCm: 231 }).heightCm, 'range');
  assert.equal(validateBody({ ...M, age: NaN }).age, 'required');
});

test('macros: calories from macros match the calorie target (auto suggestions)', () => {
  for (const goal of ['lose', 'maintain', 'gain'])
    for (let cal = 1200; cal <= 4500; cal += 50) {
      const m = suggestMacros(cal, goal);
      assert.ok(Number.isInteger(m.protein) && Number.isInteger(m.carbs) && Number.isInteger(m.fat));
      assert.ok(Math.abs(macroGap(cal, m)) <= 8, `${goal} ${cal}: gap ${macroGap(cal, m)}`);
      assert.ok(isMacroConsistent(cal, m, 0.01));
    }
  assert.deepEqual(suggestMacros(2000, 'maintain'), { protein: 125, carbs: 224, fat: 67 });
  assert.equal(macroCalories({ protein: 125, carbs: 224, fat: 67 }), 1999);
});

test('macros: 4/4/9 kcal per gram and goal-specific protein share', () => {
  assert.equal(macroCalories({ protein: 10, carbs: 10, fat: 10 }), 170);
  assert.ok(suggestMacros(2000, 'lose').protein > suggestMacros(2000, 'maintain').protein);
});

test('manual macros: mismatch is detected and fitCarbs restores consistency', () => {
  const manual = { protein: 150, carbs: 400, fat: 100 }; // 3100 kcal for a 2000 target
  assert.equal(isMacroConsistent(2000, manual), false);
  assert.equal(macroGap(2000, manual), 1100);
  const fixed = fitCarbs(2000, manual);
  assert.deepEqual([fixed.protein, fixed.fat], [150, 100]);
  assert.ok(isMacroConsistent(2000, fixed));
  assert.equal(fitCarbs(500, { protein: 100, carbs: 5, fat: 50 }).carbs, 0, 'carbs never negative');
});
