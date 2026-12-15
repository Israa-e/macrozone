import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers.mjs';

const placeholders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
const hasArabic = (s) => /[؀-ۿ]/.test(s);

for (const [name, mod, keysName, entryFn] of [
  ['profile/weight', 'i18n/health', 'HEALTH_KEYS', 'getHealthEntry'],
  ['scanner', 'i18n/scan', 'STRING_KEYS', 'getEntry'],
]) {
  test(`${name} strings: every key has English and Arabic, with matching {placeholders}`, async () => {
    const m = await load(mod);
    const keys = m[keysName];
    assert.ok(keys.length > 50);
    for (const k of keys) {
      const e = m[entryFn](k);
      assert.ok(e.en.trim() && e.ar.trim(), `${k} has an empty language`);
      assert.equal(placeholders(e.en), placeholders(e.ar), `${k}: placeholders differ between en and ar`);
    }
  });
}

test('Arabic profile/weight strings are actually Arabic (unit symbols and the language label excepted)', async () => {
  const m = await load('i18n/health');
  const exempt = new Set(['common.lang', 'weight.none']);
  for (const k of m.HEALTH_KEYS) if (!exempt.has(k)) assert.ok(hasArabic(m.getHealthEntry(k).ar), `${k} has no Arabic text`);
});

test('translateHealth substitutes every occurrence of a placeholder', async () => {
  const m = await load('i18n/health');
  assert.equal(m.translateHealth('en', 'err.range', { min: 25, max: 400 }), 'Enter a value between 25 and 400.');
  assert.match(m.translateHealth('ar', 'err.range', { min: 25, max: 400 }), /25.*400/);
});

test('date and delta formatting use Western digits in both languages', async () => {
  const m = await load('i18n/health');
  const iso = new Date(2026, 5, 15, 14, 30).toISOString();
  assert.match(m.formatWhen(iso, 'ar'), /15/);
  assert.match(m.formatWhen(iso, 'ar'), /2026/);
  assert.doesNotMatch(m.formatWhen(iso, 'ar'), /[٠-٩]/);
  assert.deepEqual([m.formatDelta(-1.24), m.formatDelta(0.4), m.formatDelta(0)], ['-1.2', '+0.4', '0.0']);
});

test('a missing sex has its own message, not the "enter a number" one (found in Android QA)', async () => {
  const m = await load('i18n/health');
  for (const lang of ['en', 'ar']) {
    assert.notEqual(m.translateHealth(lang, 'err.sex'), m.translateHealth(lang, 'err.required'));
  }
});

test('"over 1 day" has a singular form in both languages (found in Android QA)', async () => {
  const m = await load('i18n/health');
  assert.equal(m.translateHealth('en', 'weight.overOneDay'), 'over 1 day');
  assert.doesNotMatch(m.translateHealth('en', 'weight.overOneDay'), /days/);
  assert.ok(m.translateHealth('ar', 'weight.overOneDay').length > 0);
});

test('meal reminder notifications exist in both languages and are really Arabic in Arabic', async () => {
  const m = await load('i18n/app');
  for (const k of ['notif.title', 'notif.lunch', 'notif.dinner']) {
    assert.ok(m.translateApp('en', k).trim(), `${k} has no English`);
    assert.ok(hasArabic(m.translateApp('ar', k)), `${k} has no Arabic text`);
    assert.notEqual(m.translateApp('ar', k), m.translateApp('en', k));
  }
});

test('reminder alerts and time label exist in both languages', async () => {
  const m = await load('i18n/app');
  for (const k of ['rem.offTitle', 'rem.offBody', 'rem.errBody', 'rem.times', 'set.wrong']) {
    assert.ok(m.translateApp('en', k).trim() && m.translateApp('ar', k).trim(), `${k} missing a language`);
  }
  for (const k of ['rem.offTitle', 'rem.offBody', 'rem.errBody']) assert.ok(hasArabic(m.translateApp('ar', k)), `${k} has no Arabic text`);
});
