/** Minimal binary glTF 2.0 (GLB) writer for a `BodyMesh`: positions in metres, one triangle primitive. */
import type { BodyMesh } from './engine';

const pad4 = (n: number) => (n + 3) & ~3;

export function meshToGlb(mesh: BodyMesh): Uint8Array {
  const vCount = mesh.positions.length / 3;
  const pos = new Float32Array(mesh.positions.length);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i++) {
    pos[i] = mesh.positions[i] / 100; // cm -> m
    const k = i % 3;
    if (pos[i] < min[k]) min[k] = pos[i];
    if (pos[i] > max[k]) max[k] = pos[i];
  }
  const posBytes = pos.byteLength;
  const idxBytes = mesh.indices.byteLength;
  const binLen = pad4(posBytes + idxBytes);
  const json = {
    asset: { version: '2.0', generator: 'macrozone-procedural' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, mode: 4 }] }],
    buffers: [{ byteLength: binLen }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: posBytes, target: 34962 },
      { buffer: 0, byteOffset: posBytes, byteLength: idxBytes, target: 34963 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: vCount, type: 'VEC3', min, max },
      { bufferView: 1, componentType: 5125, count: mesh.indices.length, type: 'SCALAR' },
    ],
  };
  const jsonBytes = new TextEncoder().encode(JSON.stringify(json));
  const jsonLen = pad4(jsonBytes.length);
  const total = 12 + 8 + jsonLen + 8 + binLen;
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); // 'glTF'
  dv.setUint32(4, 2, true);
  dv.setUint32(8, total, true);
  dv.setUint32(12, jsonLen, true);
  dv.setUint32(16, 0x4e4f534a, true); // 'JSON'
  out.set(jsonBytes, 20);
  out.fill(0x20, 20 + jsonBytes.length, 20 + jsonLen); // pad JSON with spaces
  const binAt = 20 + jsonLen;
  dv.setUint32(binAt, binLen, true);
  dv.setUint32(binAt + 4, 0x004e4942, true); // 'BIN\0'
  out.set(new Uint8Array(pos.buffer), binAt + 8);
  out.set(new Uint8Array(mesh.indices.buffer, mesh.indices.byteOffset, idxBytes), binAt + 8 + posBytes);
  return out;
}
