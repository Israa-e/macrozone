// Entry bundled by scripts/body/render-guide.mjs: the default MakeHuman body of each profile, as plain JSON.
import { shapeFrom } from '../../src/body/avatar';
import { makeHumanEngine } from '../../src/body/makehuman/engine';
import { FEMALE_META } from '../../src/body/makehuman/female';
import { MALE_META } from '../../src/body/makehuman/male';

const out: Record<string, { positions: number[]; indices: number[]; heightCm: number; landmarks: Record<string, number> }> = {};
for (const model of ['female', 'male'] as const) {
  const shape = shapeFrom(model, {}, null);
  const m = makeHumanEngine.generate(shape, 'high');
  const meta = model === 'female' ? FEMALE_META : MALE_META;
  // landmark heights as a fraction of the body, found on the neutral body the way a tape would be placed
  const landmarks = Object.fromEntries(Object.entries(meta.landmarks).map(([k, v]) => [k, Math.round(((v as number) / meta.heightCm) * 1000) / 1000]));
  out[model] = { positions: Array.from(m.positions), indices: Array.from(m.indices), heightCm: shape.heightCm, landmarks };
}
process.stdout.write(JSON.stringify(out));
