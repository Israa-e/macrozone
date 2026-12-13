// Offline 3D viewer. Bundled with three.js into one script by scripts/build-viewer.mjs (see src/viewer/viewerHtml.ts).
// Receives plain JSON messages from the app (no network, nothing leaves the device) and renders mannequin meshes.
import {
  AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, DirectionalLight, Group, HemisphereLight, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene, SRGBColorSpace, WebGLRenderer,
} from 'three';

const FOV = 28;
const ZOOM_MIN = 0.6;
const ZOOM_MAX = 2.5;
const MORPH_MS = 550;
const CAM_MS = 380;
const SIDE_GAP = 62; // cm between the two bodies' axes
const FIT_H = 206; // cm of height always in frame at zoom 1 (same for every avatar: fair comparison)
const CENTER_Y = 92;

const send = (m) => {
  const s = JSON.stringify(m);
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s);
  else if (window.parent && window.parent !== window) window.parent.postMessage(s, '*');
};

let renderer;
try {
  renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
} catch (e) {
  send({ t: 'error', reason: 'webgl' });
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = SRGBColorSpace;
renderer.setClearColor(0x000000, 0);
document.body.appendChild(renderer.domElement);
renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  send({ t: 'error', reason: 'context-lost' });
});

const scene = new Scene();
const camera = new PerspectiveCamera(FOV, 1, 10, 2000);

// soft studio lighting: sky/ground fill + warm key + cool fill + rim. One rig for every avatar.
scene.add(new HemisphereLight(0xffffff, 0xcdd6f2, 1.0));
scene.add(new AmbientLight(0xffffff, 0.25));
const key = new DirectionalLight(0xfff1e0, 1.9);
key.position.set(-160, 260, 220);
const fill = new DirectionalLight(0xdbe6ff, 0.55);
fill.position.set(200, 120, 160);
const rim = new DirectionalLight(0xffffff, 0.9);
rim.position.set(60, 180, -240);
scene.add(key, fill, rim);

// soft contact shadow, shared by all avatars
const shadowTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(60,50,35,0.34)');
  grad.addColorStop(1, 'rgba(60,50,35,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
})();
const shadowGeo = new PlaneGeometry(1, 1);
shadowGeo.rotateX(-Math.PI / 2);
const shadowMat = new MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });

const TONES = { neutral: 0xc9c1f5, goal: 0x6fd8c8 };
const materials = {};
const material = (tone) =>
  (materials[tone] ||= new MeshStandardMaterial({ color: TONES[tone] || TONES.neutral, roughness: 0.6, metalness: 0 }));

/** avatars[i] = { group, mesh, geo, shadow, cur, from, to, n } */
let avatars = [];
let indexAttr = null;
let topology = '';
let layout = 'single';
let yaw = 0;
let zoom = 1;
let camAnim = null;
let morphT0 = 0;
let raf = 0;
let dirty = true;

const ease = (t) => 1 - (1 - t) ** 3;
const norm = (d) => ((d % 360) + 360) % 360;
const shortest = (a, b) => ((((b - a) % 360) + 540) % 360) - 180;

function resize() {
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = w + 'px';
  renderer.domElement.style.height = h + 'px';
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  invalidate();
}

function place() {
  const n = avatars.length;
  avatars.forEach((a, i) => {
    a.group.position.x = n > 1 ? (i - (n - 1) / 2) * SIDE_GAP : 0;
  });
  const t = Math.tan((FOV * Math.PI) / 360);
  const needW = n > 1 ? SIDE_GAP * (n - 1) + 70 : 80;
  const dist = Math.max(FIT_H / 2 / t, needW / camera.aspect / 2 / t) / zoom;
  camera.position.set(0, CENTER_Y, dist);
  camera.lookAt(0, CENTER_Y, 0);
  avatars.forEach((a) => (a.group.rotation.y = (yaw * Math.PI) / 180));
}

function frame(now) {
  raf = 0;
  let busy = false;
  if (camAnim) {
    const t = Math.min(1, (now - camAnim.t0) / CAM_MS);
    const e = ease(t);
    yaw = norm(camAnim.yaw0 + camAnim.turn * e);
    zoom = camAnim.zoom0 + (camAnim.zoom1 - camAnim.zoom0) * e;
    if (t >= 1) {
      camAnim = null;
      send({ t: 'camera', yaw, zoom }); // so the app's Front/Side/Back buttons follow the animation
    } else busy = true;
    dirty = true;
  }
  for (const a of avatars) {
    if (!a.morphing) continue;
    const t = Math.min(1, (now - morphT0) / MORPH_MS);
    const e = ease(t);
    const attr = a.geo.attributes.position;
    const arr = attr.array;
    for (let i = 0; i < arr.length; i++) arr[i] = a.from[i] + (a.to[i] - a.from[i]) * e;
    attr.needsUpdate = true;
    a.geo.computeVertexNormals();
    if (t >= 1) a.morphing = false;
    else busy = true;
    dirty = true;
  }
  if (dirty) {
    dirty = false;
    place();
    renderer.render(scene, camera);
  }
  if (busy) raf = requestAnimationFrame(frame);
}

function invalidate() {
  dirty = true;
  if (!raf) raf = requestAnimationFrame(frame);
}

function disposeAvatar(a) {
  scene.remove(a.group);
  a.geo.dispose(); // the shared material, shadow geometry and textures are reused, not disposed per avatar
}

function setScene(m) {
  layout = m.layout === 'side' ? 'side' : 'single';
  const bodies = m.bodies || [];
  if (m.indices) {
    indexAttr = new BufferAttribute(Uint32Array.from(m.indices), 1);
    topology = m.topology;
  }
  if (!indexAttr || bodies.length === 0) return;
  // drop avatars that no longer exist, add new ones
  while (avatars.length > bodies.length) disposeAvatar(avatars.pop());
  const nVerts = bodies[0].positions.length;
  bodies.forEach((b, i) => {
    const target = Float32Array.from(b.positions);
    let a = avatars[i];
    if (a && a.n !== target.length) {
      disposeAvatar(a);
      a = null;
    }
    if (!a) {
      const geo = new BufferGeometry();
      geo.setAttribute('position', new BufferAttribute(new Float32Array(target), 3));
      geo.setIndex(indexAttr);
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      const mesh = new Mesh(geo, material(b.tone));
      mesh.frustumCulled = false;
      const shadow = new Mesh(shadowGeo, shadowMat);
      shadow.scale.set(60, 1, 38);
      shadow.position.y = 0.2;
      const group = new Group();
      group.add(shadow, mesh);
      scene.add(group);
      a = { group, mesh, geo, n: target.length, morphing: false, from: null, to: null };
      avatars[i] = a;
    } else {
      a.mesh.material = material(b.tone);
      a.from = new Float32Array(a.geo.attributes.position.array);
      a.to = target;
      a.morphing = !m.snap;
      if (m.snap) {
        a.geo.attributes.position.array.set(target);
        a.geo.attributes.position.needsUpdate = true;
        a.geo.computeVertexNormals();
      }
    }
  });
  if (nVerts) morphT0 = performance.now();
  invalidate();
  send({ t: 'rendered', count: avatars.length, topology });
}

function setCamera(m) {
  const targetYaw = typeof m.yaw === 'number' ? m.yaw : yaw;
  const targetZoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, typeof m.zoom === 'number' ? m.zoom : zoom));
  if (m.animate === false) {
    yaw = norm(targetYaw);
    zoom = targetZoom;
    camAnim = null;
  } else camAnim = { t0: performance.now(), yaw0: yaw, turn: shortest(yaw, targetYaw), zoom0: zoom, zoom1: targetZoom };
  invalidate();
}

function dispose() {
  avatars.forEach(disposeAvatar);
  avatars = [];
  Object.values(materials).forEach((m) => m.dispose());
  shadowMat.dispose();
  shadowGeo.dispose();
  shadowTex.dispose();
  renderer.dispose();
}

window.__mz = (raw) => {
  let m;
  try {
    m = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return;
  }
  if (!m || typeof m !== 'object') return;
  try {
    if (m.t === 'scene') setScene(m);
    else if (m.t === 'camera') setCamera(m);
    else if (m.t === 'dispose') dispose();
  } catch (e) {
    send({ t: 'error', reason: String((e && e.message) || e) });
  }
};
window.addEventListener('message', (e) => {
  if (typeof e.data === 'string') window.__mz(e.data);
});
document.addEventListener('message', (e) => {
  if (typeof e.data === 'string') window.__mz(e.data);
});
window.addEventListener('resize', resize);
window.addEventListener('pagehide', dispose);

// ---- touch / mouse: one pointer turns the body, two pointers (or the wheel) zoom
const el = renderer.domElement;
const pts = new Map();
let pinch0 = 0;
let zoom0 = 1;
let lastSent = 0;
const report = (force) => {
  const now = performance.now();
  if (force || now - lastSent > 120) {
    lastSent = now;
    send({ t: 'camera', yaw, zoom });
  }
};
el.addEventListener('pointerdown', (e) => {
  el.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  camAnim = null;
  if (pts.size === 2) {
    const [p, q] = [...pts.values()];
    pinch0 = Math.hypot(p.x - q.x, p.y - q.y);
    zoom0 = zoom;
  }
});
el.addEventListener('pointermove', (e) => {
  const p = pts.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p.x;
  p.x = e.clientX;
  p.y = e.clientY;
  if (pts.size >= 2) {
    const [a, b] = [...pts.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch0 > 0 && d > 0) zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom0 * (d / pinch0)));
  } else yaw = norm(yaw + dx * 0.7);
  invalidate();
  report(false);
});
const up = (e) => {
  pts.delete(e.pointerId);
  pinch0 = 0;
  report(true);
};
el.addEventListener('pointerup', up);
el.addEventListener('pointercancel', up);
el.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom * (e.deltaY < 0 ? 1.1 : 0.9)));
    invalidate();
    report(true);
  },
  { passive: false },
);

resize();
send({ t: 'ready' });
