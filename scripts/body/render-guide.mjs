// Offline: renders the pictures used by the measurement guides, from the same MakeHuman body as the 3D avatar.
//   node scripts/body/render-guide.mjs
// Needs Google Chrome (headless, software GL). Writes assets/guide/<model>-<view>.png (transparent background) and
// src/body/guideProfile.ts (how wide the body is at every height, so the tape and markers sit on the outline).
// Same lights and colour as viewer/main.js, but an orthographic camera, so a height in centimetres is the same
// number of pixels everywhere in the picture.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mz-guide-'));
const PX = 4; // pixels per centimetre
const FRAME = { x: 38, y0: -3, y1: 181 }; // centimetres shown: x from -38 to 38, y from -3 to 181 (keep in sync with src/components/body/guideFrame.ts)
const VIEWS = { front: 0, side: 90, back: 180 };

// 1. the two default bodies
await build({ entryPoints: [path.join(root, 'scripts/body/guide-mesh.ts')], bundle: true, platform: 'node', format: 'esm', outfile: path.join(tmp, 'mesh.mjs'), logLevel: 'error' });
const meshes = JSON.parse(execFileSync('node', [path.join(tmp, 'mesh.mjs')], { maxBuffer: 1 << 28 }).toString());

// 2. the page that draws one body
await build({
  stdin: {
    resolveDir: root,
    contents: `
import { AmbientLight, BufferAttribute, BufferGeometry, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, OrthographicCamera, Scene, SRGBColorSpace, WebGLRenderer } from 'three';
const { mesh, yaw, frame, px } = window.__job;
const W = (frame.x * 2) * px, H = (frame.y1 - frame.y0) * px;
const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = SRGBColorSpace; renderer.setClearColor(0x000000, 0);
document.body.appendChild(renderer.domElement);
const scene = new Scene();
scene.add(new HemisphereLight(0xffffff, 0xcdd6f2, 1.0));
scene.add(new AmbientLight(0xffffff, 0.25));
const key = new DirectionalLight(0xfff1e0, 1.9); key.position.set(-160, 260, 220);
const fill = new DirectionalLight(0xdbe6ff, 0.55); fill.position.set(200, 120, 160);
const rim = new DirectionalLight(0xffffff, 0.9); rim.position.set(60, 180, -240);
scene.add(key, fill, rim);
const geo = new BufferGeometry();
geo.setAttribute('position', new BufferAttribute(new Float32Array(mesh.positions), 3));
geo.setIndex(mesh.indices);
geo.computeVertexNormals();
const body = new Mesh(geo, new MeshStandardMaterial({ color: 0xc9c1f5, roughness: 0.6, metalness: 0 }));
body.rotation.y = (yaw * Math.PI) / 180; // the body turns, the lights stay: every picture is lit the same way
scene.add(body);
const cam = new OrthographicCamera(-frame.x, frame.x, frame.y1, frame.y0, 10, 2000);
cam.position.set(0, 0, 600);
renderer.render(scene, cam);
document.title = 'done';
`,
  },
  bundle: true, minify: true, format: 'iife', target: 'es2018', outfile: path.join(tmp, 'page.js'), logLevel: 'error',
});

fs.mkdirSync(path.join(root, 'assets/guide'), { recursive: true });
const chrome = process.env.CHROME || 'google-chrome';
for (const model of Object.keys(meshes)) {
  for (const [view, yaw] of Object.entries(VIEWS)) {
    const job = { mesh: meshes[model], yaw, frame: FRAME, px: PX };
    const html = path.join(tmp, `${model}-${view}.html`);
    fs.writeFileSync(html, `<!DOCTYPE html><html><body style="margin:0;background:transparent"><script>window.__job=${JSON.stringify(job)}</script><script src="page.js"></script></body></html>`);
    const png = path.join(root, 'assets/guide', `${model}-${view}.png`);
    execFileSync(chrome, [
      '--headless=new', '--no-sandbox', '--disable-gpu-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--default-background-color=00000000', '--hide-scrollbars', `--window-size=${FRAME.x * 2 * PX},${(FRAME.y1 - FRAME.y0) * PX}`,
      '--virtual-time-budget=4000', `--screenshot=${png}`, `file://${html}`,
    ], { stdio: 'ignore' });
    console.log('wrote', path.relative(root, png));
  }
}

// 3. how wide the body is at every height, per view: x-intervals of the outline at each whole centimetre.
// `trunk` is the same without the arms, so the tape on the chest is not as wide as the arms.
const arms = new Set(JSON.parse(fs.readFileSync(path.join(root, 'scripts/body/arm-vertices.json'), 'utf8')));
function spansFor(m, yaw, skipArms) {
  const a = (yaw * Math.PI) / 180;
  const p = m.positions;
  const pts = [];
  for (let i = 0; i < p.length; i += 3) pts.push([p[i] * Math.cos(a) + p[i + 2] * Math.sin(a), p[i + 1]]);
  // exact coverage: where each triangle crosses the horizontal line at every whole centimetre
  const rows = Array.from({ length: Math.ceil(m.heightCm) + 2 }, () => []);
  const idx = m.indices;
  for (let t = 0; t < idx.length; t += 3) {
    if (skipArms && (arms.has(idx[t]) || arms.has(idx[t + 1]) || arms.has(idx[t + 2]))) continue;
    const v = [pts[idx[t]], pts[idx[t + 1]], pts[idx[t + 2]]];
    const lo = Math.max(0, Math.ceil(Math.min(v[0][1], v[1][1], v[2][1])));
    const hi = Math.min(rows.length - 1, Math.floor(Math.max(v[0][1], v[1][1], v[2][1])));
    for (let y = lo; y <= hi; y++) {
      const xs = [];
      for (let e = 0; e < 3; e++) {
        const [x0, y0] = v[e];
        const [x1, y1] = v[(e + 1) % 3];
        if ((y0 <= y && y1 >= y) || (y1 <= y && y0 >= y)) xs.push(y1 === y0 ? x0 : x0 + ((x1 - x0) * (y - y0)) / (y1 - y0), ...(y1 === y0 ? [x1] : []));
      }
      if (xs.length) rows[y].push([Math.min(...xs), Math.max(...xs)]);
    }
  }
  return rows.map((iv) => {
    iv.sort((u, w) => u[0] - w[0]);
    const out = [];
    for (const [u, w] of iv) {
      const last = out[out.length - 1];
      if (last && u - last[1] < 0.3) last[1] = Math.max(last[1], w);
      else out.push([u, w]);
    }
    return out.map(([u, w]) => [Math.round(u * 10) / 10, Math.round(w * 10) / 10]);
  });
}
const profile = {};
const trunk = {};
for (const [model, m] of Object.entries(meshes)) {
  profile[model] = {};
  trunk[model] = {};
  for (const [view, yaw] of Object.entries(VIEWS)) {
    profile[model][view] = spansFor(m, yaw, false);
    trunk[model][view] = spansFor(m, yaw, true);
  }
}
const heights = Object.fromEntries(Object.entries(meshes).map(([k, m]) => [k, m.heightCm]));
const landmarks = Object.fromEntries(Object.entries(meshes).map(([k, m]) => [k, m.landmarks]));
fs.writeFileSync(
  path.join(root, 'src/body/guideProfile.ts'),
  `// GENERATED by scripts/body/render-guide.mjs. Do not edit by hand.\n// GUIDE_PROFILE[model][view][y]: the x-intervals (cm from the body axis, screen right is positive) the body covers at y cm.\nexport const GUIDE_HEIGHT_CM = ${JSON.stringify(heights)} as const;\nexport const GUIDE_LANDMARKS: Record<'female' | 'male', Record<'neck' | 'chest' | 'waist' | 'hips' | 'thigh' | 'calf' | 'arm', number>> = ${JSON.stringify(landmarks)};\nexport const GUIDE_TRUNK: Record<'female' | 'male', Record<'front' | 'side' | 'back', [number, number][][]>> = ${JSON.stringify(trunk)};\nexport const GUIDE_PROFILE: Record<'female' | 'male', Record<'front' | 'side' | 'back', [number, number][][]>> = ${JSON.stringify(profile)};\n`,
);
console.log('wrote src/body/guideProfile.ts');
fs.rmSync(tmp, { recursive: true, force: true });
