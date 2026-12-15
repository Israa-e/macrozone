// Dependency-free test runner: `npm test`.
// Transpiles src/**/*.ts with the project's TypeScript, replaces AsyncStorage with an in-memory stub,
// then runs tests/*.test.mjs with node:test. Nothing is written inside the project.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/%20/g, ' ')), '..');
const src = path.join(root, 'src');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'macrozone-tests-'));

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? walk(p) : p.endsWith('.ts') && !p.endsWith('.d.ts') ? [p] : [];
  });

const rel = (from, to) => {
  const r = path.relative(path.dirname(from), to).split(path.sep).join('/');
  return r.startsWith('.') ? r : './' + r;
};

fs.mkdirSync(path.join(out, '_stubs'), { recursive: true });
fs.writeFileSync(
  path.join(out, '_stubs', 'async-storage.mjs'),
  `const m = new Map();
export default {
  getItem: async (k) => (m.has(k) ? m.get(k) : null),
  setItem: async (k, v) => void m.set(k, String(v)),
  removeItem: async (k) => void m.delete(k),
  clear: async () => m.clear(),
  getAllKeys: async () => [...m.keys()],
};`,
);

// Stand-ins for the native modules the reminder code uses. They record every call in globalThis.__notif so tests can check
// ordering (for example "channel exists before the permission prompt", which Android 13+ requires).
fs.writeFileSync(
  path.join(out, '_stubs', 'react-native.mjs'),
  `export const Platform = { get OS() { return globalThis.__platform ?? 'android'; } };`,
);
fs.writeFileSync(
  path.join(out, '_stubs', 'expo-notifications.mjs'),
  `const n = () => globalThis.__notif;
export const resetNotifications = (over = {}) => {
  globalThis.__notif = { log: [], channels: new Map(), scheduled: new Map(), permission: 'undetermined', willGrant: true, ...over };
};
resetNotifications();
export const AndroidImportance = { DEFAULT: 5, HIGH: 6, MAX: 7 };
export const SchedulableTriggerInputTypes = { DAILY: 'daily' };
export const setNotificationHandler = () => {};
export const setNotificationChannelAsync = async (id, cfg) => {
  n().log.push('channel:' + id);
  n().channels.set(id, cfg);
  return cfg;
};
export const getPermissionsAsync = async () => ({ status: n().permission });
export const requestPermissionsAsync = async () => {
  n().log.push('permission-request');
  // Android 13+: without a channel there is no prompt, so nothing can be granted.
  const promptable = globalThis.__platform === 'ios' || n().channels.size > 0;
  n().permission = promptable && n().willGrant ? 'granted' : 'denied';
  return { status: n().permission };
};
let seq = 0;
export const scheduleNotificationAsync = async ({ identifier, content, trigger }) => {
  await new Promise((r) => setTimeout(r, 1)); // real calls are async: lets overlapping operations interleave
  const id = identifier ?? 'random-' + ++seq;
  n().log.push('schedule:' + id);
  n().scheduled.set(id, { id, content, trigger });
  return id;
};
export const cancelAllScheduledNotificationsAsync = async () => {
  await new Promise((r) => setTimeout(r, 1));
  n().log.push('cancel-all');
  n().scheduled.clear();
};
export const getAllScheduledNotificationsAsync = async () => [...n().scheduled.values()];`,
);

for (const file of walk(src)) {
  const target = path.join(out, path.relative(src, file)).replace(/\.ts$/, '.mjs');
  const js = ts
    .transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } })
    .outputText.replace(/(from\s+|import\s*\()(['"])([^'"]+)\2/g, (m, pre, q, spec) => {
      let next = spec;
      if (spec === '@react-native-async-storage/async-storage') next = rel(target, path.join(out, '_stubs', 'async-storage.mjs'));
      else if (spec === 'expo-notifications') next = rel(target, path.join(out, '_stubs', 'expo-notifications.mjs'));
      else if (spec === 'react-native') next = rel(target, path.join(out, '_stubs', 'react-native.mjs'));
      else if (spec.startsWith('@/')) next = rel(target, path.join(out, spec.slice(2))) + '.mjs';
      else if (spec.startsWith('.') && !/\.\w+$/.test(spec)) next = spec + '.mjs';
      return `${pre}${q}${next}${q}`;
    });
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, js);
}

const tests = fs.readdirSync(path.join(root, 'tests')).filter((f) => f.endsWith('.test.mjs')).map((f) => path.join(root, 'tests', f));
const r = spawnSync(process.execPath, ['--test', ...tests], { stdio: 'inherit', env: { ...process.env, MZ_BUILD: out } });
fs.rmSync(out, { recursive: true, force: true });
process.exit(r.status ?? 1);
