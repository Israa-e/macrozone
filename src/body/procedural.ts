/**
 * Built-in engine: lofts the existing cross-section model (`buildSlices`) into a closed, smooth mesh.
 * Every body part is a tube through its slices (one ring of vertices per slice) with capped ends. The vertex count
 * depends only on the detail level, never on the measurements, so any two bodies can be morphed vertex by vertex.
 * Pure maths: no React, no native code, no network.
 */
import { BodyEngine, BodyMesh, PROCEDURAL_CAPABILITIES } from './engine';
import { Detail, PartId, Shape, buildSlices } from './avatar';
import { makeHumanEngine } from './makehuman/engine';

const RING_POINTS: Record<Detail, number> = { high: 28, low: 18 };
const PART_ORDER: PartId[] = ['torso', 'neck', 'head', 'legL', 'legR', 'footL', 'footR', 'armL', 'armR', 'handL', 'handR'];

export function generateProceduralMesh(shape: Shape, detail: Detail = 'high'): BodyMesh {
  const seg = RING_POINTS[detail];
  const slices = buildSlices(shape, detail);
  const pos: number[] = [];
  const idx: number[] = [];
  const counts: number[] = [];

  for (const part of PART_ORDER) {
    const rows = slices.filter((s) => s.part === part).sort((p, q) => p.y - q.y);
    if (rows.length < 2) continue;
    counts.push(rows.length);
    const base = pos.length / 3;
    for (const s of rows) {
      for (let j = 0; j < seg; j++) {
        const t = (j / seg) * Math.PI * 2;
        // +z is the front: the circle starts at the side and turns through the front
        pos.push(s.cx + s.a * Math.cos(t), s.y, s.cz + s.b * Math.sin(t));
      }
    }
    for (let i = 0; i < rows.length - 1; i++) {
      for (let j = 0; j < seg; j++) {
        const a = base + i * seg + j;
        const b = base + i * seg + ((j + 1) % seg);
        const c = base + (i + 1) * seg + j;
        const d = base + (i + 1) * seg + ((j + 1) % seg);
        idx.push(a, c, b, b, c, d);
      }
    }
    // end caps: a centre vertex per end closes the tube
    const cap = (row: number, up: boolean) => {
      const s = rows[row];
      const centre = pos.length / 3;
      pos.push(s.cx, s.y, s.cz);
      for (let j = 0; j < seg; j++) {
        const a = base + row * seg + j;
        const b = base + row * seg + ((j + 1) % seg);
        if (up) idx.push(centre, b, a);
        else idx.push(centre, a, b);
      }
    };
    cap(0, false);
    cap(rows.length - 1, true);
  }

  return {
    positions: Float32Array.from(pos),
    indices: Uint32Array.from(idx),
    topology: `procedural:${detail}:${seg}:${counts.join('.')}`,
  };
}

export const proceduralEngine: BodyEngine = {
  capabilities: PROCEDURAL_CAPABILITIES,
  generate: generateProceduralMesh,
};

/**
 * The engine the app uses. Swap this one line to plug in another `BodyEngine`.
 * The realistic MakeHuman body is the default; the procedural mannequin above stays as the dependency-free fallback.
 */
export const activeEngine: BodyEngine = makeHumanEngine;
