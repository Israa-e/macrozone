/**
 * Where the tape and the numbered markers go on the guide pictures. The pictures are renders of the same body as the 3D
 * avatar (scripts/body/render-guide.mjs); this module maps a guide's "fraction of body height" to a real height on that
 * body and finds the outline of the right body part there. Pure maths, no React.
 */
import { LEVEL, PartId, ViewName } from './avatar';
import { GUIDE_HEIGHT_CM, GUIDE_LANDMARKS, GUIDE_PROFILE, GUIDE_TRUNK } from './guideProfile';

export type GuideModel = 'female' | 'male';

/** The part of the picture that is visible: 76 cm wide, from 3 cm below the floor to 181 cm (keep in sync with the render script). */
export const GUIDE_FRAME = { halfWidth: 38, floor: -3, top: 181 } as const;
export const GUIDE_ASPECT = (GUIDE_FRAME.halfWidth * 2) / (GUIDE_FRAME.top - GUIDE_FRAME.floor);

type Anchor = [guideLevel: number, bodyFraction: number];

function remap(anchors: Anchor[], level: number): number {
  if (level <= anchors[0][0]) return anchors[0][1];
  for (let i = 1; i < anchors.length; i++) {
    const [l1, f1] = anchors[i];
    if (level <= l1) {
      const [l0, f0] = anchors[i - 1];
      return f0 + ((level - l0) / (l1 - l0)) * (f1 - f0);
    }
  }
  return anchors[anchors.length - 1][1];
}

/**
 * Height in cm of a guide level on this body. The guides give heights as generic proportions (LEVEL); the landmarks
 * measured on the real body (waist, hips, ...) pull those proportions to where the tape really goes.
 */
export function levelCm(model: GuideModel, part: PartId, level: number): number {
  const lm = GUIDE_LANDMARKS[model];
  const anchors: Anchor[] = part.startsWith('arm')
    ? [[0, 0], [LEVEL.armMid, lm.arm], [1, 1]]
    : [[0, 0], [LEVEL.calf, lm.calf], [LEVEL.thigh, lm.thigh], [LEVEL.hips, lm.hips], [LEVEL.waist, lm.waist], [LEVEL.chest, lm.chest], [0.857, lm.neck], [1, 1]];
  return remap(anchors, level) * GUIDE_HEIGHT_CM[model];
}

/** +1 when the part is on the right of the picture, -1 on the left, 0 when it is centred or the side cannot be told. */
function sideOf(part: PartId, view: ViewName): number {
  if (view === 'side') return 0;
  if (!/^(arm|hand|leg|foot)[LR]$/.test(part)) return 0;
  const right = part.endsWith('R'); // the person's right is on the left of the picture from the front
  return (view === 'front') === right ? -1 : 1;
}

export type Outline = { x: number; w: number; left: boolean };

/** The outline of `part` on this body at `yCm`: its centre and width in cm, or null above the head / below the floor. */
export function outlineAt(model: GuideModel, view: ViewName, part: PartId, yCm: number): Outline | null {
  // trunk, neck and head are measured without the arms (an arm touching the chest is not part of the chest),
  // except at the shoulders, where the shoulder itself is the point of the measurement
  const withArms = /^(arm|hand|leg|foot)/.test(part) || yCm >= SHOULDER_FRACTION * GUIDE_HEIGHT_CM[model];
  const rows = (withArms ? GUIDE_PROFILE : GUIDE_TRUNK)[model][view];
  const spans = rows[Math.max(0, Math.min(rows.length - 1, Math.round(yCm)))];
  if (!spans || spans.length === 0) return null;
  const side = sideOf(part, view);
  let [lo, hi] = ((): [number, number] => {
    if (side === 0) {
      // trunk, neck, head: the span on the body axis, joined with the pieces right next to it (two legs just below the crotch)
      let i = spans.reduce((best, s, k) => (dist(s) < dist(spans[best]) ? k : best), 0);
      let [a, b] = spans[i];
      for (let k = i - 1; k >= 0 && a - spans[k][1] < JOIN_CM; k--) a = spans[k][0];
      for (let k = i + 1; k < spans.length && spans[k][0] - b < JOIN_CM; k++) b = spans[k][1];
      return [a, b];
    }
    const mine = spans.filter((s) => ((s[0] + s[1]) / 2) * side > 0 || (s[0] < 0 && s[1] > 0));
    const pool = mine.length ? mine : spans;
    // limbs: the span farthest from the axis on that side (an arm beside the body, not the trunk)
    const far = pool.reduce((best, s) => (Math.abs(s[0] + s[1]) > Math.abs(best[0] + best[1]) ? s : best));
    return [far[0], far[1]];
  })();
  if (side !== 0 && lo < 0 && hi > 0) {
    // a span that joins both legs (at the crotch) is cut at the body axis
    if (/^leg|^foot/.test(part)) {
      if (side < 0) hi = 0;
      else lo = 0;
    }
  }
  if (side !== 0 && /^arm|^hand/.test(part) && hi - lo > ARM_CM * 1.6) {
    // the arm is joined to the trunk here (shoulder, armpit): keep only its outer part
    if (side < 0) hi = lo + ARM_CM;
    else lo = hi - ARM_CM;
  }
  return { x: (lo + hi) / 2, w: hi - lo, left: (lo + hi) / 2 < -1 };
}

/** From this fraction of the body height up, the trunk is measured across the shoulders (arms included). */
const SHOULDER_FRACTION = 0.79;
/** Pieces of the trunk closer than this are one body (the gap between the legs below the crotch). */
const JOIN_CM = 2.5;
/** Roughly how wide an upper arm is. */
const ARM_CM = 8;

const dist = (s: [number, number]) => (s[0] <= 0 && s[1] >= 0 ? 0 : Math.min(Math.abs(s[0]), Math.abs(s[1])));
