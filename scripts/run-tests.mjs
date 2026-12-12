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

for (const file of walk(src)) {
  const target = path.join(out, path.relative(src, file)).replace(/\.ts$/, '.mjs');
  const js = ts
    .transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } })
    .outputText.replace(/(from\s+|import\s*\()(['"])([^'"]+)\2/g, (m, pre, q, spec) => {
      let next = spec;
      if (spec === '@react-native-async-storage/async-storage') next = rel(target, path.join(out, '_stubs', 'async-storage.mjs'));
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
