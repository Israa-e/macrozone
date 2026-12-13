/** Messages between the app and the offline 3D viewer. Pure functions so they can be tested without a browser. */
import type { Detail, Shape } from './avatar';
import { activeEngine } from './procedural';

export type Tone = 'neutral' | 'goal';
export type ViewerBody = { shape: Shape; tone?: Tone };
export type Layout = 'single' | 'side';

export type ViewerEvent =
  | { t: 'ready' }
  | { t: 'rendered'; count: number; topology: string }
  | { t: 'camera'; yaw: number; zoom: number }
  | { t: 'error'; reason: string };

const r2 = (v: number) => Math.round(v * 100) / 100;

/**
 * The scene message for a list of bodies. The triangle indices are only included when the viewer does not already
 * have this topology (`known`), so changing measurements sends vertex positions only.
 */
export function buildSceneMessage(
  bodies: ViewerBody[],
  layout: Layout,
  detail: Detail,
  known: string | null,
  snap = false,
): { message: string; topology: string } {
  const meshes = bodies.map((b) => activeEngine.generate(b.shape, detail));
  const topology = meshes[0]?.topology ?? '';
  const msg: Record<string, unknown> = {
    t: 'scene',
    layout,
    snap,
    topology,
    bodies: bodies.map((b, i) => ({ tone: b.tone ?? 'neutral', positions: Array.from(meshes[i].positions, r2) })),
  };
  if (meshes.length && known !== topology) msg.indices = Array.from(meshes[0].indices);
  return { message: JSON.stringify(msg), topology };
}

export const cameraMessage = (yaw: number | undefined, zoom: number | undefined, animate = true): string =>
  JSON.stringify({ t: 'camera', yaw, zoom, animate });

export function parseViewerEvent(raw: unknown): ViewerEvent | null {
  if (typeof raw !== 'string') return null;
  try {
    const m = JSON.parse(raw) as ViewerEvent;
    if (!m || typeof m !== 'object') return null;
    if (m.t === 'ready' || m.t === 'rendered' || m.t === 'camera' || m.t === 'error') return m;
  } catch {
    // not ours
  }
  return null;
}

