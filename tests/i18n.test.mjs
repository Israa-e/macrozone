import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers.mjs';

const L = await load('i18n/languages');
const C = await load('i18n/catalog');
const F = await load('i18n/format');
const app = await load('i18n/app');
const health = await load('i18n/health');
const scan = await load('i18n/scan');

const CODES = ['ar', 'en', 'fr', 'es', 'de', 'tr', 'pt', 'hi', 'ur'];
const NAMESPACES = ['scan', 'app', 'health', 'body', 'guide'];
const placeholders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
const SCRIPT = { ar: /[؀-ۿ]/, ur: /[؀-ۿ]/, hi: /[ऀ-ॿ]/ };

/**
 * Strings that are legitimately the same as English in some languages: the brand, units and abbreviations used as written
 * everywhere, a data source's name, words that really are the same in a language (French "Suggestions", "Calories"...).
 * Anything else identical to English in another language is an untranslated string and fails the test.
 */
const SAME_AS_ENGLISH_OK = new Set([
  'scan.src.usda', 'scan.q.sauce.tahini', 'scan.review.kcal', 'scan.review.protein', 'scan.ing.calories', 'scan.q.hidden_ingredients.no',
  'app.notif.title', 'app.auth.brand', 'scan.chat.title', 'scan.chat.msgs', 'app.common.kcal', 'app.common.g', 'app.hero.a11y', 'app.macro.title', 'app.add.calories', 'app.add.suggest',
  'app.set.macros', 'app.set.bmr', 'app.rem.minute', 'app.set.srcManual', 'app.summary.calories', 'app.summary.protein', 'app.macro.protein', 'app.macro.proteinShort',
  'app.macro.carbsShort', 'app.macro.fatShort', 'app.units.imperial', 'app.setup.optional', 'app.auth.devRedirect',
  'health.weight.none', 'health.common.kcal', 'health.targets.macros', 'health.targets.manual', 'health.targets.protein', 'health.weight.trends', 'health.calc.bmr',
  'body.none', 'body.session.field', 'body.cm', 'body.in', 'body.lb', 'body.kg', 'body.ft', 'body.km', 'body.mi', 'body.degC', 'body.degF',
  'body.hist.pct', 'body.guide.posture', 'body.body.avatar',
]);

// ---------------------------------------------------------------- the registry
test('registry: the nine languages, each with its own native name, in a stable order', () => {
  assert.deepEqual(L.LANGUAGES.map((l) => l.code).sort(), [...CODES].sort());
  const native = Object.fromEntries(L.LANGUAGES.map((l) => [l.code, l.nativeName]));
  assert.deepEqual(native, { ar: 'العربية', en: 'English', fr: 'Français', es: 'Español', de: 'Deutsch', tr: 'Türkçe', pt: 'Português', hi: 'हिन्दी', ur: 'اردو' });
  assert.equal(new Set(L.LANGUAGES.map((l) => l.nativeName)).size, 9, 'native names are unique');
  assert.equal(L.DEFAULT_LANG, 'en');
});

test('registry: only Arabic and Urdu are right-to-left', () => {
  for (const l of L.LANGUAGES) assert.equal(l.rtl, l.code === 'ar' || l.code === 'ur', l.code);
  for (const c of CODES) assert.equal(L.isRtlLang(c), c === 'ar' || c === 'ur');
  assert.equal(L.isRtlLang('zz'), false);
});

test('registry: isLang accepts exactly the supported codes (a stored value is never trusted)', () => {
  for (const c of CODES) assert.equal(L.isLang(c), true);
  for (const bad of ['', 'EN', 'zz', 'en-US', null, undefined, 3, {}]) assert.equal(L.isLang(bad), false, String(bad));
});

test('registry: every language formats with Western digits (nu-latn)', () => {
  for (const c of CODES) assert.match(L.intlLocale(c), /-u-nu-latn$/, c);
});

test('every language has a catalog with all five namespaces', () => {
  for (const c of CODES) {
    assert.ok(C.CATALOGS[c], `${c} catalog missing`);
    assert.deepEqual(Object.keys(C.CATALOGS[c]).sort(), [...NAMESPACES].sort(), c);
  }
  assert.deepEqual(Object.keys(C.CATALOGS).sort(), [...CODES].sort(), 'a catalog without a registry entry would never be reachable');
});

// ---------------------------------------------------------------- completeness of every translation file
for (const ns of NAMESPACES) {
  test(`${ns}: every language has exactly the English keys, none empty, placeholders identical`, () => {
    const en = C.CATALOGS.en[ns];
    const keys = Object.keys(en);
    assert.ok(keys.length > 100, `${ns} has ${keys.length} keys`);
    for (const lang of CODES) {
      const table = C.CATALOGS[lang][ns];
      assert.deepEqual(Object.keys(table).sort(), [...keys].sort(), `${lang}/${ns}: key set differs from English`);
      for (const k of keys) {
        const v = table[k];
        assert.equal(typeof v, 'string', `${lang}/${ns}.${k}`);
        assert.ok(v.trim().length > 0, `${lang}/${ns}.${k} is empty`);
        assert.equal(v, v.trim(), `${lang}/${ns}.${k} has leading/trailing space`);
        assert.equal(placeholders(v), placeholders(en[k]), `${lang}/${ns}.${k}: placeholders ${placeholders(v)} vs English ${placeholders(en[k])}`);
        assert.doesNotMatch(v, /\bTODO\b|\bFIXME\b|\bXXX\b|[Ll]orem ipsum|\[object|\bundefined\b|\bnull\b/, `${lang}/${ns}.${k} looks like a placeholder`);
      }
    }
  });
}

test('no string is left in English in another language (apart from the documented identical ones)', () => {
  const offenders = [];
  for (const lang of CODES) {
    if (lang === 'en') continue;
    for (const ns of NAMESPACES) {
      for (const [k, en] of Object.entries(C.CATALOGS.en[ns])) {
        if (C.CATALOGS[lang][ns][k] === en && !SAME_AS_ENGLISH_OK.has(`${ns}.${k}`) && /[A-Za-z]{3}/.test(en)) offenders.push(`${lang}/${ns}.${k}`);
      }
    }
  }
  assert.deepEqual(offenders, [], 'untranslated: ' + offenders.slice(0, 20).join(', '));
});

test('the allowed-identical list has no stale entries', () => {
  const real = new Set();
  for (const lang of CODES) if (lang !== 'en') for (const ns of NAMESPACES) for (const [k, en] of Object.entries(C.CATALOGS.en[ns])) if (C.CATALOGS[lang][ns][k] === en) real.add(`${ns}.${k}`);
  const stale = [...SAME_AS_ENGLISH_OK].filter((k) => !real.has(k) && k !== 'app.auth.devRedirect');
  assert.deepEqual(stale, []);
});

for (const lang of ['ar', 'ur', 'hi']) {
  test(`${lang} strings are written in ${lang}'s own script (identical-to-English ones excepted)`, () => {
    const bad = [];
    for (const ns of NAMESPACES) {
      for (const [k, v] of Object.entries(C.CATALOGS[lang][ns])) {
        if (!SCRIPT[lang].test(v) && !SAME_AS_ENGLISH_OK.has(`${ns}.${k}`) && /[A-Za-z]/.test(v)) bad.push(`${ns}.${k}: ${v}`);
      }
    }
    assert.deepEqual(bad, []);
  });
}

test('Urdu uses Urdu letters (ک ی ہ), never the Arabic-only ك ي ه ة', () => {
  for (const ns of NAMESPACES) for (const [k, v] of Object.entries(C.CATALOGS.ur[ns])) assert.doesNotMatch(v, /[كيةه]/, `ur/${ns}.${k}: ${v}`);
});

test('the brand is always the Latin "Nomi", in every language (never translated or transliterated)', () => {
  for (const lang of CODES) {
    assert.equal(C.CATALOGS[lang].app['auth.brand'], 'Nomi', lang);
    assert.equal(C.CATALOGS[lang].app['notif.title'], 'Nomi', lang);
    assert.match(C.CATALOGS[lang].app['summary.title'], /Nomi/, `${lang} summary title`);
    for (const ns of NAMESPACES) for (const [k, v] of Object.entries(C.CATALOGS[lang][ns])) assert.doesNotMatch(v, /نومي|نومی|नोमी|Nomi‏/, `${lang}/${ns}.${k} spells the brand in another script`);
  }
});

test('the old two-language toggles are gone: no string claims to switch "EN/AR"', () => {
  for (const lang of CODES) for (const ns of NAMESPACES) for (const k of Object.keys(C.CATALOGS[lang][ns])) assert.ok(!['common.lang', 'lang.toggle'].includes(k), `${lang}/${ns}.${k}`);
});

test('short labels stay short enough for the tab bar and chips in every language', () => {
  for (const lang of CODES) {
    for (const k of ['tab.home', 'tab.add', 'tab.meals', 'tab.settings']) {
      const v = C.CATALOGS[lang].app[k];
      assert.ok(v.length <= 16, `${lang} ${k} "${v}" is ${v.length} characters`);
    }
    for (const k of ['common.save', 'common.cancel', 'common.delete', 'common.edit']) assert.ok(C.CATALOGS[lang].app[k].length <= 16, `${lang} ${k}`);
  }
});

// ---------------------------------------------------------------- lookups
test('translate: placeholders are filled everywhere, every occurrence, in every language', () => {
  for (const lang of CODES) {
    const t = health.translateHealth(lang, 'err.range', { min: 25, max: 400 });
    assert.ok(t.includes('25') && t.includes('400'), `${lang}: ${t}`);
    assert.doesNotMatch(t, /\{/);
  }
  assert.equal(health.translateHealth('en', 'err.range', { min: 25, max: 400 }), 'Enter a value between 25 and 400.');
  assert.equal(C.fill('{a} and {a}', { a: 1 }), '1 and 1');
  assert.equal(C.fill('{a} {b}', { a: 1 }), '1 {b}', 'a missing variable is left visible, not a crash');
});

test('translate: an unknown language falls back to English instead of crashing', () => {
  assert.equal(app.translateApp('zz', 'tab.home'), app.translateApp('en', 'tab.home'));
  assert.equal(C.translateIn('app', 'en', 'no.such.key'), 'no.such.key');
});

test('a short unit-aware message takes the unit as a variable (one message for kg and lb)', () => {
  for (const lang of CODES) {
    assert.match(health.translateHealth(lang, 'progress.toGo', { n: '4.5', unit: 'UNIT' }), /4[.,٫]5.*UNIT|UNIT.*4[.,٫]5/, lang);
    assert.match(health.translateHealth(lang, 'weight.deleteBody', { v: '70.0', unit: 'UNIT', when: 'WHEN' }), /UNIT/, lang);
  }
});

test('scanner, profile and app key lists are the English key lists (one source of truth)', () => {
  assert.deepEqual([...scan.STRING_KEYS].sort(), Object.keys(C.CATALOGS.en.scan).sort());
  assert.deepEqual([...health.HEALTH_KEYS].sort(), Object.keys(C.CATALOGS.en.health).sort());
  assert.deepEqual([...app.APP_KEYS].sort(), Object.keys(C.CATALOGS.en.app).sort());
});

// ---------------------------------------------------------------- dates, numbers
test('dates use Western digits in every language and follow the language', () => {
  const iso = new Date(2026, 5, 15, 14, 30).toISOString();
  for (const lang of CODES) {
    const when = health.formatWhen(iso, lang);
    assert.match(when, /15/, `${lang}: ${when}`);
    assert.match(when, /2026/, `${lang}: ${when}`);
    assert.doesNotMatch(when, /[٠-٩۰-۹०-९]/, `${lang} uses non-western digits: ${when}`);
  }
  assert.notEqual(health.formatWhen(iso, 'fr'), health.formatWhen(iso, 'en'));
  assert.notEqual(health.formatDay(iso, 'de'), health.formatDay(iso, 'en'));
});

test('numbers: the decimal separator follows the language, digits stay 0-9', () => {
  assert.equal(F.formatFixed(72.5, 'en', 1), '72.5');
  for (const lang of ['fr', 'es', 'de', 'tr', 'pt']) assert.equal(F.formatFixed(72.5, lang, 1), '72,5', lang);
  assert.equal(F.formatFixed(72.5, 'hi', 1), '72.5');
  for (const lang of ['ar', 'ur']) assert.match(F.formatFixed(72.5, lang, 1), /^72[.٫]5$/, lang);
  for (const lang of CODES) assert.doesNotMatch(F.formatFixed(1234.5, lang, 1), /[٠-٩۰-۹०-९]/, lang);
});

test('numbers: rounding, trimming and signs', () => {
  assert.equal(F.formatTrim(72, 'en', 1), '72');
  assert.equal(F.formatTrim(72.04, 'en', 1), '72');
  assert.equal(F.formatTrim(72.25, 'en', 1), '72.3');
  assert.equal(F.formatFixed(0.05, 'en', 1), '0.1');
  assert.deepEqual([F.formatSigned(-1.24, 'en'), F.formatSigned(0.4, 'en'), F.formatSigned(0, 'en'), F.formatSigned(-0.04, 'en')], ['-1.2', '+0.4', '0.0', '0.0']);
  assert.equal(F.formatSigned(0.4, 'de'), '+0,4');
  assert.equal(F.formatInt(1234, 'en'), '1,234');
  assert.equal(F.formatInt(1234567, 'en'), '1,234,567');
  assert.equal(F.formatFixed(NaN, 'en'), '');
  assert.equal(F.formatFixed(-0, 'en', 1), '0.0', 'no negative zero');
  assert.deepEqual([health.formatDelta(-1.24), health.formatDelta(0.4), health.formatDelta(0)], ['-1.2', '+0.4', '0.0']);
});

test('numbers typed in any language are understood', () => {
  assert.equal(F.parseLocalizedNumber('72.5'), 72.5);
  assert.equal(F.parseLocalizedNumber('72,5'), 72.5);
  assert.equal(F.parseLocalizedNumber('٧٢٫٥'), 72.5, 'Arabic-Indic digits and decimal separator');
  assert.equal(F.parseLocalizedNumber('۷۲٫۵'), 72.5, 'Persian/Urdu digits');
  assert.equal(F.parseLocalizedNumber('७२.५'), 72.5, 'Devanagari digits');
  assert.equal(F.parseLocalizedNumber(' 74 '), 74);
  for (const bad of ['', 'abc', '7 2', '--1', '1.2.3']) assert.ok(Number.isNaN(F.parseLocalizedNumber(bad)), `"${bad}"`);
  assert.equal(F.normalizeDigits('٣٠,٥'), '30.5');
});
