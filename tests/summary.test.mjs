import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers.mjs';

const macros = await load('utils/macros');
const app = await load('i18n/app');

const MEALS = [
  { id: '1', name: 'Oats', calories: 350, protein: 12, carbs: 60, fat: 7, createdAt: new Date().toISOString() },
  { id: '2', name: 'Chicken', calories: 500, protein: 45, carbs: 10, fat: 20, createdAt: new Date().toISOString() },
];
const GOALS = { calories: 2000, protein: 120, carbs: 200, fat: 60 };

test('daily summary defaults to English and sums the meals', () => {
  const text = macros.buildSummary(MEALS, GOALS);
  assert.match(text, /^Nomi Daily Summary/);
  assert.match(text, /Calories: 850 \/ 2000/);
  assert.match(text, /Protein: 57g \/ 120g/);
  assert.match(text, /Meals: 2 logged today/);
});

test('daily summary can be built from Arabic labels (copy / share follow the app language)', () => {
  const labels = {
    title: app.translateApp('ar', 'summary.title'),
    calories: app.translateApp('ar', 'summary.calories'),
    protein: app.translateApp('ar', 'summary.protein'),
    carbs: app.translateApp('ar', 'summary.carbs'),
    fat: app.translateApp('ar', 'summary.fat'),
    meals: (n) => app.translateApp('ar', 'summary.meals', { n }),
    g: app.translateApp('ar', 'common.g'),
  };
  const text = macros.buildSummary(MEALS, GOALS, labels);
  assert.ok(text.startsWith('ملخص نومي اليومي'));
  assert.ok(text.includes('السعرات: 850 / 2000'));
  assert.ok(text.includes('الوجبات: 2 مسجّلة اليوم'));
  assert.ok(!text.includes('Calories'));
});
