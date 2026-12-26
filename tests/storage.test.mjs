import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { load, store } from './helpers.mjs';

const AS = await store();
const weights = await load('storage/weights');
const profileStore = await load('storage/profile');
const health = await load('storage/health');
const goalsStore = await load('storage/goals');
const prof = await load('health/profile');
const macros = await load('utils/macros');
const dates = await load('utils/dates');

const NOW = new Date(2026, 5, 15, 12, 0, 0);
const plusDays = (n) => new Date(NOW.getTime() + n * 24 * 3600 * 1000);
const INPUT = { sex: 'female', age: 30, heightCm: 165, weightKg: 60, activity: 'moderate', goal: 'maintain', calorieMode: 'auto', macroMode: 'auto' };
const MEALS = JSON.stringify([
  { id: '1', name: 'Oats', calories: 350, protein: 12, carbs: 60, fat: 7, createdAt: new Date(2026, 5, 15, 8, 0).toISOString() },
  { id: '2', name: 'Chicken', calories: 500, protein: 45, carbs: 10, fat: 20, createdAt: new Date(2026, 5, 14, 20, 0).toISOString() },
]);

beforeEach(() => AS.clear());

// ---------------------------------------------------------------- weight history
test('adding a weight stamps the current date/time and persists (survives re-reading storage)', async () => {
  const r = await weights.addWeight(71.234, NOW);
  assert.equal(r.ok, true);
  // Stored with two decimals (a weight typed in pounds is not nudged by rounding to 0.1 kg); screens show one decimal.
  assert.equal(r.entry.kg, 71.23);
  assert.equal(r.entry.at, NOW.toISOString());
  assert.deepEqual((await weights.getWeights()).map((e) => e.kg), [71.23]);
  assert.equal(JSON.parse(await AS.getItem('weights'))[0].id, r.entry.id);
});

test('a new weight never overwrites old measurements (append only)', async () => {
  const a = await weights.addWeight(72, plusDays(-2));
  const b = await weights.addWeight(71.5, plusDays(-1));
  const c = await weights.addWeight(71, NOW);
  const list = await weights.getWeights();
  assert.deepEqual(list.map((e) => e.kg), [71, 71.5, 72]);
  assert.deepEqual(list.find((e) => e.id === a.entry.id), a.entry, 'oldest entry byte-for-byte unchanged');
  assert.deepEqual(list.find((e) => e.id === b.entry.id), b.entry);
  assert.equal(c.ok, true);
});

test('invalid and duplicate entries are refused and nothing is stored', async () => {
  assert.deepEqual(await weights.addWeight(NaN), { ok: false, error: 'required' });
  assert.deepEqual(await weights.addWeight(10), { ok: false, error: 'range' });
  assert.deepEqual(await weights.addWeight(900), { ok: false, error: 'range' });
  assert.equal(await AS.getItem('weights'), null);
  assert.equal((await weights.addWeight(70, NOW)).ok, true);
  assert.deepEqual(await weights.addWeight(70, new Date(NOW.getTime() + 3600e3)), { ok: false, error: 'duplicate' });
  assert.equal((await weights.getWeights()).length, 1);
});

test('double tap: two simultaneous adds of the same weight store exactly one entry', async () => {
  const [x, y] = await Promise.all([weights.addWeight(70, NOW), weights.addWeight(70, NOW)]);
  assert.deepEqual([x.ok, y.ok].sort(), [false, true]);
  assert.equal((await weights.getWeights()).length, 1);
});

test('editing changes only the value (date kept); deleting removes only that entry', async () => {
  const a = await weights.addWeight(70, plusDays(-1));
  const b = await weights.addWeight(69, NOW);
  const edited = await weights.updateWeight(a.entry.id, 70.4);
  assert.equal(edited.ok, true);
  const list = await weights.getWeights();
  assert.deepEqual(list.find((e) => e.id === a.entry.id), { ...a.entry, kg: 70.4 });
  assert.deepEqual(list.find((e) => e.id === b.entry.id), b.entry);
  assert.deepEqual(await weights.updateWeight('nope', 70), { ok: false, error: 'missing' });
  assert.deepEqual(await weights.updateWeight(a.entry.id, 3), { ok: false, error: 'range' });
  await weights.deleteWeight(a.entry.id);
  assert.deepEqual((await weights.getWeights()).map((e) => e.id), [b.entry.id]);
});

test('corrupted weight data: app keeps working, and the damaged text is backed up before any rewrite', async () => {
  await AS.setItem('weights', '{not json');
  assert.deepEqual(await weights.getWeights(), []);
  assert.equal(await AS.getItem('weights'), '{not json', 'reading never modifies storage');
  assert.equal((await weights.addWeight(70, NOW)).ok, true);
  assert.equal(await AS.getItem('weights.damaged-backup'), '{not json');
  assert.equal((await weights.getWeights()).length, 1);
});

test('partially invalid weight data: valid entries are kept, raw copy backed up', async () => {
  const good = { id: 'g', kg: 70, at: NOW.toISOString() };
  const raw = JSON.stringify([good, { id: 'bad', kg: 'x', at: 'y' }]);
  await AS.setItem('weights', raw);
  assert.deepEqual(await weights.getWeights(), [good]);
  await weights.addWeight(69, plusDays(1));
  assert.equal(await AS.getItem('weights.damaged-backup'), raw);
});

// ---------------------------------------------------------------- profile storage + migration
test('missing profile is reported as missing, not as an error', async () => {
  assert.deepEqual(await profileStore.loadProfile(), { status: 'missing' });
});

test('migration: an unversioned (v0) profile is upgraded to the current version and re-saved', async () => {
  await AS.setItem('profile', JSON.stringify({ sex: 'male', age: 40, heightCm: 180, activity: 'light', goal: 'lose' }));
  const r = await profileStore.loadProfile();
  assert.equal(r.status, 'ok');
  assert.deepEqual([r.profile.version, r.profile.calorieMode, r.profile.macroMode], [1, 'auto', 'auto']);
  assert.equal(JSON.parse(await AS.getItem('profile')).version, 1, 'upgraded format persisted');
});

test('migration: a manual mode without its manual value falls back to automatic instead of breaking', async () => {
  await AS.setItem('profile', JSON.stringify({ version: 1, sex: 'male', age: 40, heightCm: 180, activity: 'light', goal: 'lose', calorieMode: 'manual', macroMode: 'manual' }));
  const r = await profileStore.loadProfile();
  assert.deepEqual([r.profile.calorieMode, r.profile.macroMode], ['auto', 'auto']);
});

test('corrupted / invalid profile: reported as invalid; backed up (not lost) when the user saves a new one', async () => {
  for (const bad of ['{oops', JSON.stringify({ version: 1, sex: 'x' }), JSON.stringify([1, 2]), JSON.stringify({ version: 1, sex: 'male', age: 5, heightCm: 180, activity: 'light', goal: 'lose' })]) {
    await AS.setItem('profile', bad);
    assert.equal((await profileStore.loadProfile()).status, 'invalid', bad);
  }
  await AS.setItem('profile', '{oops');
  assert.equal((await health.saveProfileInput(INPUT, NOW)).ok, true);
  assert.equal(await AS.getItem('profile.unreadable-backup'), '{oops');
  assert.equal((await profileStore.loadProfile()).status, 'ok');
});

test('a profile from a newer app version is not misread and not silently overwritten', async () => {
  const future = JSON.stringify({ version: 99, whatever: true });
  await AS.setItem('profile', future);
  assert.equal((await profileStore.loadProfile()).status, 'future');
  assert.equal(await health.syncGoals(), null);
  assert.equal(await AS.getItem('profile'), future);
});

// ---------------------------------------------------------------- goals integration
test('saving a profile writes the automatic targets into the EXISTING goals key', async () => {
  assert.equal((await health.saveProfileInput(INPUT, NOW)).ok, true);
  const g = await goalsStore.getGoals();
  assert.equal(g.calories, 2046); // 1320.25 x 1.55 = 2046.39, goal maintain
  assert.deepEqual([g.protein, g.carbs, g.fat], [128, 231, 68]); // 25% / 45% / 30% split of 2046 kcal
  assert.ok(Math.abs(g.protein * 4 + g.carbs * 4 + g.fat * 9 - g.calories) <= 8, 'macro calories match the calorie goal');
  assert.ok(prof.sameGoals(g, (await health.syncGoals()).goals), 'stored goals equal the resolved goals');
});

test('first profile: previous goals are backed up; the weight entry is created once', async () => {
  await goalsStore.saveGoals({ calories: 1800, protein: 120, carbs: 200, fat: 60 });
  await health.saveProfileInput(INPUT, NOW);
  assert.deepEqual(JSON.parse(await AS.getItem('goals.before-profile')), { calories: 1800, protein: 120, carbs: 200, fat: 60 });
  assert.equal((await weights.getWeights()).length, 1);
  await health.saveProfileInput({ ...INPUT, age: 31 }, plusDays(1)); // same weight -> no new entry
  assert.equal((await weights.getWeights()).length, 1);
  assert.equal(JSON.parse(await AS.getItem('goals.before-profile')).calories, 1800, 'backup not overwritten later');
});

test('changing the weight in the profile ADDS an entry and keeps the old one', async () => {
  await health.saveProfileInput(INPUT, NOW);
  await health.saveProfileInput({ ...INPUT, weightKg: 58 }, plusDays(1));
  assert.deepEqual((await weights.getWeights()).map((e) => e.kg), [58, 60]);
});

test('automatic targets recalculate when profile data changes', async () => {
  await health.saveProfileInput(INPUT, NOW);
  const before = (await goalsStore.getGoals()).calories;
  await health.saveProfileInput({ ...INPUT, activity: 'very' }, NOW);
  assert.equal((await goalsStore.getGoals()).calories, 2277); // 1320.25 x 1.725
  await health.saveProfileInput({ ...INPUT, goal: 'lose' }, NOW);
  assert.ok((await goalsStore.getGoals()).calories < before);
});

test('automatic targets recalculate when a NEW weight is logged, and when it is edited or deleted', async () => {
  await health.saveProfileInput(INPUT, NOW);
  const r = await health.addWeightEntry(70, plusDays(1));
  assert.equal(r.ok, true);
  assert.equal((await goalsStore.getGoals()).calories, 2201); // (700 + 1031.25 - 150 - 161) x 1.55 = 2201.39
  await health.editWeightEntry(r.entry.id, 65);
  assert.equal((await goalsStore.getGoals()).calories, Math.round((650 + 1031.25 - 150 - 161) * 1.55));
  await health.removeWeightEntry(r.entry.id);
  assert.equal((await goalsStore.getGoals()).calories, 2046, 'back to the 60 kg entry');
});

test('manual calorie target is NOT overwritten by profile or weight changes', async () => {
  await health.saveProfileInput({ ...INPUT, calorieMode: 'manual', manualCalories: 1900 }, NOW);
  assert.equal((await goalsStore.getGoals()).calories, 1900);
  await health.saveProfileInput({ ...INPUT, calorieMode: 'manual', manualCalories: 1900, activity: 'extra' }, NOW);
  await health.addWeightEntry(75, plusDays(1));
  assert.equal((await goalsStore.getGoals()).calories, 1900);
  const resolved = await health.syncGoals();
  assert.deepEqual([resolved.calorieSource, resolved.macroSource], ['manual', 'auto']);
  const g = await goalsStore.getGoals();
  assert.ok(Math.abs(g.protein * 4 + g.carbs * 4 + g.fat * 9 - 1900) <= 8, 'auto macros follow the manual calories');
});

test('switching back from manual to automatic restores the calculated target', async () => {
  await health.saveProfileInput({ ...INPUT, calorieMode: 'manual', manualCalories: 1900 }, NOW);
  await health.saveProfileInput({ ...INPUT, calorieMode: 'auto', manualCalories: 1900 }, NOW);
  assert.equal((await goalsStore.getGoals()).calories, 2046);
});

test('manual macros are kept exactly; automatic macros stay automatic', async () => {
  const manualMacros = { protein: 140, carbs: 230, fat: 70 };
  await health.saveProfileInput({ ...INPUT, macroMode: 'manual', manualMacros }, NOW);
  const g = await goalsStore.getGoals();
  assert.deepEqual([g.protein, g.carbs, g.fat], [140, 230, 70]);
  assert.equal(g.calories, 2046, 'calories still automatic');
});

test('invalid profile input is rejected without touching anything', async () => {
  for (const bad of [{ ...INPUT, age: 17 }, { ...INPUT, age: NaN }, { ...INPUT, weightKg: 5 }, { ...INPUT, heightCm: 20 }, { ...INPUT, calorieMode: 'manual', manualCalories: 100 }, { ...INPUT, calorieMode: 'manual' }]) {
    assert.deepEqual(await health.saveProfileInput(bad, NOW), { ok: false, error: 'invalid' });
  }
  assert.equal(await AS.getItem('profile'), null);
  assert.equal(await AS.getItem('weights'), null);
  assert.equal(await AS.getItem('goals'), null);
});

test('goal progress start: set when the goal is chosen, kept on later edits, restarted when the goal type changes', async () => {
  await health.saveProfileInput({ ...INPUT, goal: 'lose', targetWeightKg: 55 }, NOW);
  let p = (await profileStore.loadProfile()).profile;
  assert.deepEqual([p.goalStartWeightKg, p.targetWeightKg], [60, 55]);
  await health.saveProfileInput({ ...INPUT, goal: 'lose', targetWeightKg: 55, weightKg: 58 }, plusDays(5));
  p = (await profileStore.loadProfile()).profile;
  assert.equal(p.goalStartWeightKg, 60, 'start kept');
  await health.saveProfileInput({ ...INPUT, goal: 'gain', targetWeightKg: 62, weightKg: 58 }, plusDays(6));
  p = (await profileStore.loadProfile()).profile;
  assert.equal(p.goalStartWeightKg, 58, 'new goal type restarts progress');
  await health.saveProfileInput({ ...INPUT, goal: 'maintain', targetWeightKg: 62, weightKg: 58 }, plusDays(7));
  assert.equal((await profileStore.loadProfile()).profile.targetWeightKg, undefined, 'maintain has no target weight');
});

// ---------------------------------------------------------------- existing data and behaviour unchanged
test('no profile: existing goals and meals are left completely untouched', async () => {
  const goals = JSON.stringify({ calories: 1800, protein: 120, carbs: 200, fat: 60 });
  await AS.setItem('goals', goals);
  await AS.setItem('meals', MEALS);
  assert.equal(await health.syncGoals(), null);
  const snap = await health.loadHealth();
  assert.equal(snap.profile.status, 'missing');
  assert.equal(await AS.getItem('goals'), goals);
  assert.equal(await AS.getItem('meals'), MEALS);
});

test('profile and weight operations never modify stored meals', async () => {
  await AS.setItem('meals', MEALS);
  await health.saveProfileInput(INPUT, NOW);
  const w = await health.addWeightEntry(61, plusDays(1));
  await health.editWeightEntry(w.entry.id, 62);
  await health.removeWeightEntry(w.entry.id);
  await health.saveProfileInput({ ...INPUT, goal: 'lose', calorieMode: 'manual', manualCalories: 1700 }, plusDays(2));
  assert.equal(await AS.getItem('meals'), MEALS, 'byte-for-byte identical');
});

test('today-only meal totals are unchanged by the new system', async () => {
  const meals = JSON.parse(MEALS);
  const today = dates.filterToday(meals, NOW);
  assert.deepEqual(today.map((m) => m.id), ['1']);
  assert.deepEqual(macros.getTotals(today), { calories: 350, protein: 12, carbs: 60, fat: 7 });
  assert.deepEqual(macros.getTotals(meals), { calories: 850, protein: 57, carbs: 70, fat: 27 });
  assert.deepEqual(dates.groupByDay(meals, NOW).map((g) => g.label), ['Today', 'Yesterday']);
});

test('legacy goals behaviour unchanged: defaults, validation fallback, save and reset', async () => {
  assert.deepEqual(await goalsStore.getGoals(), goalsStore.DEFAULT_GOALS);
  await AS.setItem('goals', JSON.stringify({ calories: 1700, protein: -1, carbs: 'x', fat: 50 }));
  assert.deepEqual(await goalsStore.getGoals(), { calories: 1700, protein: 150, carbs: 250, fat: 50 });
  await goalsStore.saveGoals({ calories: 1500, protein: 100, carbs: 150, fat: 50 });
  assert.equal((await goalsStore.getGoals()).calories, 1500);
  await goalsStore.resetGoals();
  assert.deepEqual(await goalsStore.getGoals(), goalsStore.DEFAULT_GOALS);
});

test('loadHealth self-heals: goals out of sync with the profile are corrected on load', async () => {
  await health.saveProfileInput(INPUT, NOW);
  await goalsStore.saveGoals({ calories: 999, protein: 1, carbs: 1, fat: 1 });
  const snap = await health.loadHealth();
  assert.equal(snap.resolved.goals.calories, 2046);
  assert.equal((await goalsStore.getGoals()).calories, 2046);
});
