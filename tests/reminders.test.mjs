import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { load, store } from './helpers.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const n = await load('utils/notifications');
const R = await load('storage/reminders');
const app = await load('i18n/app');
const stub = await import(pathToFileURL(path.join(process.env.MZ_BUILD, '_stubs/expo-notifications.mjs')).href);
const storage = await store();
const LUNCH = n.reminderId({ hour: 12, minute: 0 });
const DINNER = n.reminderId({ hour: 18, minute: 0 });
const T = (lang, key) => app.translateApp(lang, key);
const state = () => globalThis.__notif;
const flag = () => storage.getItem(n.REMINDERS_KEY);
const bodies = () => [...state().scheduled.values()].map((r) => r.content.body).sort();

beforeEach(async () => {
  globalThis.__platform = 'android';
  stub.resetNotifications();
  await storage.clear();
});

test('enabling: the channel exists BEFORE the permission prompt (Android 13+), with default importance', async () => {
  assert.equal(await n.enableMealReminders('en'), true);
  const log = state().log;
  assert.ok(log.indexOf('channel:' + n.REMINDER_CHANNEL_ID) < log.indexOf('permission-request'), log.join(','));
  const ch = state().channels.get(n.REMINDER_CHANNEL_ID);
  assert.equal(ch.importance, stub.AndroidImportance.DEFAULT);
  assert.equal(ch.name, T('en', 'notif.channel'));
  assert.equal(await flag(), 'true');
});

test('enabling schedules exactly the lunch (12:00) and dinner (18:00) reminders on that channel, in the current language', async () => {
  await n.enableMealReminders('en');
  assert.equal(state().scheduled.size, 2);
  const lunch = state().scheduled.get(LUNCH);
  const dinner = state().scheduled.get(DINNER);
  assert.deepEqual([lunch.trigger.hour, lunch.trigger.minute, dinner.trigger.hour, dinner.trigger.minute], [12, 0, 18, 0]);
  assert.equal(lunch.trigger.channelId, n.REMINDER_CHANNEL_ID);
  assert.equal(lunch.content.body, T('en', 'notif.lunch'));
  assert.equal(dinner.content.body, T('en', 'notif.dinner'));
  assert.equal(lunch.content.title, T('en', 'notif.title'));
});

test('enabling in Arabic schedules Arabic text and an Arabic channel name', async () => {
  await n.enableMealReminders('ar');
  assert.deepEqual(bodies(), [T('ar', 'notif.dinner'), T('ar', 'notif.lunch')].sort());
  assert.equal(state().channels.get(n.REMINDER_CHANNEL_ID).name, T('ar', 'notif.channel'));
  assert.ok(/[؀-ۿ]/.test(state().scheduled.get(LUNCH).content.body));
});

test('permission denied: nothing is scheduled and the saved flag is not turned on', async () => {
  stub.resetNotifications({ willGrant: false });
  assert.equal(await n.enableMealReminders('en'), false);
  assert.equal(state().scheduled.size, 0);
  assert.notEqual(await flag(), 'true');
});

test('switching language replaces the reminders: still exactly two, now in the new language, never duplicates', async () => {
  await n.enableMealReminders('en');
  await n.refreshMealReminders('ar');
  assert.equal(state().scheduled.size, 2);
  assert.deepEqual(bodies(), [T('ar', 'notif.dinner'), T('ar', 'notif.lunch')].sort());
  assert.equal(state().channels.get(n.REMINDER_CHANNEL_ID).name, T('ar', 'notif.channel'));
  await n.refreshMealReminders('ar'); // same language again (for example a second app start)
  await n.refreshMealReminders('en');
  assert.equal(state().scheduled.size, 2);
  assert.deepEqual(bodies(), [T('en', 'notif.dinner'), T('en', 'notif.lunch')].sort());
});

test('rapid language switches do not interleave: two reminders, last language wins', async () => {
  await n.enableMealReminders('en');
  await Promise.all([n.refreshMealReminders('ar'), n.refreshMealReminders('en'), n.refreshMealReminders('ar'), n.refreshMealReminders('en'), n.refreshMealReminders('ar')]);
  assert.equal(state().scheduled.size, 2);
  assert.deepEqual(bodies(), [T('ar', 'notif.dinner'), T('ar', 'notif.lunch')].sort());
});

test('disabling cancels every scheduled reminder and saves the off flag', async () => {
  await n.enableMealReminders('en');
  await n.disableMealReminders();
  assert.equal(state().scheduled.size, 0);
  assert.equal(await flag(), 'false');
});

test('a language switch racing with disabling can never bring the reminders back', async () => {
  await n.enableMealReminders('en');
  await Promise.all([n.refreshMealReminders('ar'), n.disableMealReminders(), n.refreshMealReminders('en')]);
  assert.equal(state().scheduled.size, 0);
  assert.equal(await flag(), 'false');
  await n.disableMealReminders();
  await n.refreshMealReminders('ar');
  assert.equal(state().scheduled.size, 0);
});

test('disable then enable again: two reminders in the current language', async () => {
  await n.enableMealReminders('en');
  await n.disableMealReminders();
  assert.equal(await n.enableMealReminders('ar'), true);
  assert.equal(state().scheduled.size, 2);
  assert.deepEqual(bodies(), [T('ar', 'notif.dinner'), T('ar', 'notif.lunch')].sort());
  assert.equal(await flag(), 'true');
});

test('startup refresh with reminders off does nothing: no prompt, no schedule, flag untouched', async () => {
  await n.refreshMealReminders('ar');
  assert.equal(state().log.length, 0);
  assert.equal(await flag(), null);
  await storage.setItem(n.REMINDERS_KEY, 'false');
  await n.refreshMealReminders('ar');
  assert.equal(state().log.length, 0);
  assert.equal(await flag(), 'false');
});

test('startup refresh never asks for permission and never flips the saved choice, even if the permission was revoked', async () => {
  await n.enableMealReminders('en');
  state().permission = 'denied'; // revoked in system settings
  state().log.length = 0;
  await n.refreshMealReminders('ar');
  assert.ok(!state().log.includes('permission-request'));
  assert.deepEqual(state().log, []);
  assert.equal(await flag(), 'true');
  assert.equal(bodies()[0], [T('en', 'notif.dinner'), T('en', 'notif.lunch')].sort()[0]); // left exactly as it was
});

test('startup refresh in the same language keeps two reminders (no duplicates)', async () => {
  await n.enableMealReminders('ar');
  await n.refreshMealReminders('ar');
  assert.equal(state().scheduled.size, 2);
});

test('reminders left by an older version (random ids) are cleared, not doubled', async () => {
  await stub.scheduleNotificationAsync({ content: { title: 'Nomi', body: "Don't forget to log your lunch!" }, trigger: {} });
  await stub.scheduleNotificationAsync({ content: { title: 'Nomi', body: 'Time to log your dinner!' }, trigger: {} });
  await n.enableMealReminders('en');
  assert.equal(state().scheduled.size, 2);
  assert.ok(state().scheduled.has(LUNCH) && state().scheduled.has(DINNER));
});

test('iOS has no channel to create, but reminders still schedule', async () => {
  globalThis.__platform = 'ios';
  assert.equal(await n.enableMealReminders('en'), true);
  assert.equal(state().channels.size, 0);
  assert.equal(state().scheduled.size, 2);
});

const ALL = ['ar', 'en', 'fr', 'es', 'de', 'tr', 'pt', 'hi', 'ur'];

test('every language: reminders are scheduled with that language\'s text, title "Nomi" and channel name', async () => {
  for (const lang of ALL) {
    stub.resetNotifications();
    await storage.clear();
    await n.enableMealReminders(lang);
    assert.equal(state().scheduled.size, 2, lang);
    const lunch = state().scheduled.get(LUNCH);
    const dinner = state().scheduled.get(DINNER);
    assert.equal(lunch.content.body, T(lang, 'notif.lunch'), lang);
    assert.equal(dinner.content.body, T(lang, 'notif.dinner'), lang);
    assert.equal(lunch.content.title, 'Nomi', `${lang}: the title is the brand, never translated`);
    assert.equal(state().channels.get(n.REMINDER_CHANNEL_ID).name, T(lang, 'notif.channel'), lang);
    assert.ok(lunch.content.body.trim() && dinner.content.body.trim(), lang);
  }
});

test('switching through every language in turn always leaves exactly two reminders, in the last language', async () => {
  await n.enableMealReminders('en');
  for (const lang of ALL) await n.refreshMealReminders(lang);
  await n.refreshMealReminders('hi');
  assert.equal(state().scheduled.size, 2);
  assert.deepEqual(bodies(), [T('hi', 'notif.dinner'), T('hi', 'notif.lunch')].sort());
  assert.equal(state().channels.get(n.REMINDER_CHANNEL_ID).name, T('hi', 'notif.channel'));
  assert.equal(await flag(), 'true', 'changing language does not switch the reminders off');
});

test('a language change while reminders are off schedules nothing', async () => {
  await n.enableMealReminders('en');
  await n.disableMealReminders();
  for (const lang of ALL) await n.refreshMealReminders(lang);
  assert.equal(state().scheduled.size, 0);
});

// ---------------------------------------------------------------- the user's own reminder times
const at = (h, m = 0) => ({ hour: h, minute: m });
const times = () => [...state().scheduled.values()].map((r) => `${r.trigger.hour}:${String(r.trigger.minute).padStart(2, '0')}`).sort();

test('with nothing saved the reminders are the old defaults, 12:00 and 18:00', async () => {
  assert.deepEqual(await R.loadReminderTimes(), [at(12), at(18)]);
});

test('custom times are what gets scheduled, one reminder per time, at the exact hour and minute', async () => {
  await n.enableMealReminders('en');
  await n.setReminderTimes([at(8, 30), at(13, 15), at(20, 45)], 'en');
  assert.equal(state().scheduled.size, 3);
  assert.deepEqual(times(), ['13:15', '20:45', '8:30']);
  assert.ok(state().scheduled.has(n.reminderId(at(8, 30))));
  assert.deepEqual(await R.loadReminderTimes(), [at(8, 30), at(13, 15), at(20, 45)], 'persisted');
});

test('the text fits the hour: lunch around midday, dinner in the evening, a neutral one otherwise', async () => {
  await n.enableMealReminders('de');
  await n.setReminderTimes([at(7), at(13), at(19), at(23, 30)], 'de');
  const body = (h, m = 0) => state().scheduled.get(n.reminderId(at(h, m))).content.body;
  assert.equal(body(7), T('de', 'notif.generic'));
  assert.equal(body(13), T('de', 'notif.lunch'));
  assert.equal(body(19), T('de', 'notif.dinner'));
  assert.equal(body(23, 30), T('de', 'notif.generic'));
});

test('changing the times while reminders are off only saves them: nothing is scheduled, no prompt', async () => {
  await n.setReminderTimes([at(9)], 'en');
  assert.equal(state().scheduled.size, 0);
  assert.ok(!state().log.includes('permission-request'));
  assert.deepEqual(await R.loadReminderTimes(), [at(9)]);
  await n.enableMealReminders('en'); // switching on later uses the saved time
  assert.deepEqual(times(), ['9:00']);
});

test('a language change keeps the custom times and re-schedules them in the new language', async () => {
  await n.enableMealReminders('en');
  await n.setReminderTimes([at(10), at(15, 30), at(21)], 'en');
  await n.refreshMealReminders('fr');
  assert.deepEqual(times(), ['10:00', '15:30', '21:00']);
  assert.ok([...state().scheduled.values()].every((r) => r.content.title === 'Nomi'));
  assert.equal(state().scheduled.get(n.reminderId(at(15, 30))).content.body, T('fr', 'notif.lunch'));
});

test('removing a time cancels exactly that reminder and keeps the others', async () => {
  await n.enableMealReminders('en');
  await n.setReminderTimes([at(8), at(12), at(18)], 'en');
  await n.setReminderTimes([at(8), at(18)], 'en');
  assert.deepEqual(times(), ['18:00', '8:00']);
});

test('a revoked permission is not re-requested when the times change', async () => {
  await n.enableMealReminders('en');
  state().permission = 'denied';
  state().log.length = 0;
  await n.setReminderTimes([at(9)], 'en');
  assert.ok(!state().log.includes('permission-request'));
  assert.deepEqual(await R.loadReminderTimes(), [at(9)]);
});

test('normalizing: invalid times dropped, duplicates removed, sorted, capped', () => {
  assert.deepEqual(R.normalizeTimes([at(18), at(8), at(18), { hour: 24, minute: 0 }, { hour: 5, minute: 60 }, { hour: 1.5, minute: 0 }, null, 'x', at(0, 5)]), [at(0, 5), at(8), at(18)]);
  assert.deepEqual(R.normalizeTimes('nope'), []);
  assert.deepEqual(R.normalizeTimes(undefined), []);
  const many = Array.from({ length: 12 }, (_, i) => at(i + 1));
  assert.equal(R.normalizeTimes(many).length, R.MAX_REMINDERS);
});

test('saving an empty or invalid list is refused and the saved times stay', async () => {
  await R.saveReminderTimes([at(7)]);
  await assert.rejects(() => R.saveReminderTimes([]));
  await assert.rejects(() => R.saveReminderTimes([{ hour: 99, minute: 0 }]));
  assert.deepEqual(await R.loadReminderTimes(), [at(7)]);
});

test('damaged saved data falls back to the defaults instead of crashing', async () => {
  for (const bad of ['{not json', '[]', '"x"', '[{"hour":30,"minute":0}]', 'null']) {
    await storage.setItem(R.REMINDER_TIMES_KEY, bad);
    assert.deepEqual(await R.loadReminderTimes(), [at(12), at(18)], bad);
  }
});

test('times are shown with Western digits in every language', () => {
  for (const lang of ALL) {
    const out = R.formatReminderTime(at(18, 5), lang);
    assert.match(out, /^[^\d]*(6|18):05/, `${lang}: ${out}`);
    assert.doesNotMatch(out, /[٠-٩۰-۹०-९]/, `${lang}: ${out}`);
  }
  assert.match(R.formatReminderList([at(12), at(18)], 'de'), /12:00 · 18:00/);
});
