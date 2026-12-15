import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { load, store } from './helpers.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const n = await load('utils/notifications');
const app = await load('i18n/app');
const stub = await import(pathToFileURL(path.join(process.env.MZ_BUILD, '_stubs/expo-notifications.mjs')).href);
const storage = await store();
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
  const lunch = state().scheduled.get(n.LUNCH_REMINDER_ID);
  const dinner = state().scheduled.get(n.DINNER_REMINDER_ID);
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
  assert.ok(/[؀-ۿ]/.test(state().scheduled.get(n.LUNCH_REMINDER_ID).content.body));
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
  assert.ok(state().scheduled.has(n.LUNCH_REMINDER_ID) && state().scheduled.has(n.DINNER_REMINDER_ID));
});

test('iOS has no channel to create, but reminders still schedule', async () => {
  globalThis.__platform = 'ios';
  assert.equal(await n.enableMealReminders('en'), true);
  assert.equal(state().channels.size, 0);
  assert.equal(state().scheduled.size, 2);
});
