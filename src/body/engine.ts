/**
 * Engine-agnostic body generation. Anything that turns a `Shape` (measurements) into a triangle mesh can implement
 * `BodyEngine` (the built-in procedural one, or a properly licensed OxiHuman build later) without touching the UI,
 * the viewer or the storage. The viewer only ever sees `BodyMesh` (plain numbers).
 */
import { MEASURE_KEYS, MeasureKey } from './measurements';
import type { Detail, Shape } from './avatar';

/** Indexed triangle mesh in centimetres, y up, +z towards the front of the body. */
export type BodyMesh = {
  /** x,y,z per vertex */
  positions: Float32Array;
  /** triangle corner indices (counter-clockwise seen from outside) */
  indices: Uint32Array;
  /**
   * Identifies the vertex layout. Two meshes with the same `topology` have the same vertices in the same order and
   * can be morphed by interpolating positions.
   */
  topology: string;
};

export type EngineCapabilities = {
  id: string;
  label: string;
  /** measurements that reshape the body independently */
  shapes: readonly MeasureKey[];
  /** height reshapes (scales proportions) */
  height: boolean;
  /** things a user may expect that this engine does NOT do; shown honestly, never faked */
  unsupported: readonly ('inseam' | 'weight' | 'bodyFat' | 'muscle')[];
};

export interface BodyEngine {
  readonly capabilities: EngineCapabilities;
  generate(shape: Shape, detail?: Detail): BodyMesh;
}

export const PROCEDURAL_CAPABILITIES: EngineCapabilities = {
  id: 'procedural-loft',
  label: 'Built-in procedural mannequin',
  shapes: MEASURE_KEYS,
  height: true,
  unsupported: ['inseam', 'weight', 'bodyFat', 'muscle'],
};
