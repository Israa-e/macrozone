/**
 * Measurement guide structure and the data that drives each illustration. The text lives in the `guide` message namespace (i18n/locales), referenced here by key.
 * The illustrations are drawn by the same body model as the 3D avatar (see components/body/BodyIllustration),
 * so the tape is always placed at the anatomically correct height on the figure.
 */
import { LEVEL, PartId, ViewName } from './avatar';
import { MeasureKey } from './measurements';

/** A key into the `guide` message namespace (see i18n/locales). */
export type L = string;

export const GUIDE_IDS = ['waist', 'hips', 'chest', 'shoulders', 'arm', 'thigh', 'neck', 'calf', 'inseam', 'height', 'weight'] as const;
const k = (key: string): L => key;

export type GuideId = (typeof GUIDE_IDS)[number];

export type Breathing = 'exhale' | 'normal' | 'na';

export type Marker = {
  n: number;
  part: PartId;
  /** fraction of body height */
  level: number;
  label: L;
};

export type Illustration = {
  kind: 'tape' | 'height' | 'scale';
  /** one figure per view (front, side or back) */
  views: ViewName[];
  /** where the tape goes (kind 'tape'); with `to` the tape runs lengthwise from `level` down to `to` instead of around the body */
  tape?: { part: PartId; level: number; to?: number; label: L };
  markers: Marker[];
};

export type Guide = {
  id: GuideId;
  /** the measurement fields this guide explains (empty for height / weight, which live in the profile and weight history) */
  keys: MeasureKey[];
  name: L;
  breathing: Breathing;
  breathingNote: L;
  posture: L[];
  steps: L[];
  placement: L;
  mistakes: L[];
  tip: L;
  extra?: { title: L; items: L[] }[];
  illustration: Illustration;
};


export const GUIDES: Guide[] = [
  {
    id: 'waist',
    keys: ['waist'],
    name: k('guide.waist.name'),
    breathing: 'exhale',
    breathingNote: k('guide.waist.breathingNote'),
    posture: [
      k('guide.waist.posture.0'),
      k('guide.waist.posture.1'),
      k('guide.waist.posture.2'),
    ],
    steps: [
      k('guide.waist.steps.0'),
      k('guide.waist.steps.1'),
      k('guide.waist.steps.2'),
      k('guide.waist.steps.3'),
      k('guide.waist.steps.4'),
      k('guide.waist.steps.5'),
    ],
    placement: k('guide.waist.placement'),
    mistakes: [
      k('guide.waist.mistakes.0'),
      k('guide.waist.mistakes.1'),
      k('guide.waist.mistakes.2'),
      k('guide.waist.mistakes.3'),
      k('guide.waist.mistakes.4'),
    ],
    tip: k('guide.waist.tip'),
    illustration: {
      kind: 'tape',
      views: ['front', 'side'],
      tape: { part: 'torso', level: LEVEL.waist, label: k('guide.waist.tape') },
      markers: [
        { n: 1, part: 'torso', level: LEVEL.ribLow, label: k('guide.waist.marker.0') },
        { n: 2, part: 'torso', level: LEVEL.hipBone, label: k('guide.waist.marker.1') },
      ],
    },
  },
  {
    id: 'hips',
    keys: ['hips'],
    name: k('guide.hips.name'),
    breathing: 'normal',
    breathingNote: k('guide.hips.breathingNote'),
    posture: [
      k('guide.hips.posture.0'),
      k('guide.hips.posture.1'),
      k('guide.hips.posture.2'),
    ],
    steps: [
      k('guide.hips.steps.0'),
      k('guide.hips.steps.1'),
      k('guide.hips.steps.2'),
      k('guide.hips.steps.3'),
    ],
    placement: k('guide.hips.placement'),
    mistakes: [
      k('guide.hips.mistakes.0'),
      k('guide.hips.mistakes.1'),
      k('guide.hips.mistakes.2'),
    ],
    tip: k('guide.hips.tip'),
    illustration: {
      kind: 'tape',
      views: ['front', 'side'],
      tape: { part: 'torso', level: LEVEL.hips, label: k('guide.hips.tape') },
      markers: [{ n: 1, part: 'torso', level: LEVEL.hips, label: k('guide.hips.marker.0') }],
    },
  },
  {
    id: 'chest',
    keys: ['chest'],
    name: k('guide.chest.name'),
    breathing: 'normal',
    breathingNote: k('guide.chest.breathingNote'),
    posture: [
      k('guide.chest.posture.0'),
      k('guide.chest.posture.1'),
    ],
    steps: [
      k('guide.chest.steps.0'),
      k('guide.chest.steps.1'),
      k('guide.chest.steps.2'),
      k('guide.chest.steps.3'),
    ],
    placement: k('guide.chest.placement'),
    mistakes: [
      k('guide.chest.mistakes.0'),
      k('guide.chest.mistakes.1'),
      k('guide.chest.mistakes.2'),
      k('guide.chest.mistakes.3'),
    ],
    tip: k('guide.chest.tip'),
    extra: [
      {
        title: k('guide.chest.extra.title.0'),
        items: [k('guide.chest.extra.item.0')],
      },
    ],
    illustration: {
      kind: 'tape',
      views: ['front', 'back'],
      tape: { part: 'torso', level: LEVEL.chest, label: k('guide.chest.tape') },
      markers: [{ n: 1, part: 'torso', level: LEVEL.chest, label: k('guide.chest.marker.0') }],
    },
  },
  {
    id: 'arm',
    keys: ['armL', 'armR'],
    name: k('guide.arm.name'),
    breathing: 'normal',
    breathingNote: k('guide.arm.breathingNote'),
    posture: [
      k('guide.arm.posture.0'),
      k('guide.arm.posture.1'),
    ],
    steps: [
      k('guide.arm.steps.0'),
      k('guide.arm.steps.1'),
      k('guide.arm.steps.2'),
      k('guide.arm.steps.3'),
      k('guide.arm.steps.4'),
    ],
    placement: k('guide.arm.placement'),
    mistakes: [
      k('guide.arm.mistakes.0'),
      k('guide.arm.mistakes.1'),
      k('guide.arm.mistakes.2'),
    ],
    tip: k('guide.arm.tip'),
    extra: [{ title: k('guide.arm.extra.title.0'), items: [k('guide.arm.extra.item.0')] }],
    illustration: {
      kind: 'tape',
      views: ['front'],
      tape: { part: 'armR', level: LEVEL.armMid, label: k('guide.arm.tape') },
      markers: [
        { n: 1, part: 'armR', level: 0.8, label: k('guide.arm.marker.0') },
        { n: 2, part: 'armR', level: LEVEL.elbow, label: k('guide.arm.marker.1') },
      ],
    },
  },
  {
    id: 'thigh',
    keys: ['thighL', 'thighR'],
    name: k('guide.thigh.name'),
    breathing: 'normal',
    breathingNote: k('guide.thigh.breathingNote'),
    posture: [
      k('guide.thigh.posture.0'),
      k('guide.thigh.posture.1'),
    ],
    steps: [
      k('guide.thigh.steps.0'),
      k('guide.thigh.steps.1'),
      k('guide.thigh.steps.2'),
      k('guide.thigh.steps.3'),
    ],
    placement: k('guide.thigh.placement'),
    mistakes: [
      k('guide.thigh.mistakes.0'),
      k('guide.thigh.mistakes.1'),
      k('guide.thigh.mistakes.2'),
    ],
    tip: k('guide.thigh.tip'),
    extra: [{ title: k('guide.thigh.extra.title.0'), items: [k('guide.thigh.extra.item.0')] }],
    illustration: {
      kind: 'tape',
      views: ['front'],
      tape: { part: 'legR', level: LEVEL.thigh, label: k('guide.thigh.tape') },
      markers: [
        { n: 1, part: 'legR', level: LEVEL.crotch, label: k('guide.thigh.marker.0') },
        { n: 2, part: 'legR', level: LEVEL.knee + 0.015, label: k('guide.thigh.marker.1') },
      ],
    },
  },
  {
    id: 'shoulders',
    keys: ['shoulders'],
    name: k('guide.shoulders.name'),
    breathing: 'normal',
    breathingNote: k('guide.shoulders.breathingNote'),
    posture: [
      k('guide.shoulders.posture.0'),
      k('guide.shoulders.posture.1'),
    ],
    steps: [
      k('guide.shoulders.steps.0'),
      k('guide.shoulders.steps.1'),
      k('guide.shoulders.steps.2'),
    ],
    placement: k('guide.shoulders.placement'),
    mistakes: [
      k('guide.shoulders.mistakes.0'),
      k('guide.shoulders.mistakes.1'),
      k('guide.shoulders.mistakes.2'),
    ],
    tip: k('guide.shoulders.tip'),
    illustration: {
      kind: 'tape',
      views: ['back'],
      tape: { part: 'torso', level: 0.8, label: k('guide.shoulders.tape') },
      markers: [{ n: 1, part: 'torso', level: 0.8, label: k('guide.shoulders.marker.0') }],
    },
  },
  {
    id: 'neck',
    keys: ['neck'],
    name: k('guide.neck.name'),
    breathing: 'normal',
    breathingNote: k('guide.neck.breathingNote'),
    posture: [
      k('guide.neck.posture.0'),
      k('guide.neck.posture.1'),
    ],
    steps: [
      k('guide.neck.steps.0'),
      k('guide.neck.steps.1'),
      k('guide.neck.steps.2'),
    ],
    placement: k('guide.neck.placement'),
    mistakes: [
      k('guide.neck.mistakes.0'),
      k('guide.neck.mistakes.1'),
      k('guide.neck.mistakes.2'),
    ],
    tip: k('guide.neck.tip'),
    illustration: {
      kind: 'tape',
      views: ['front', 'side'],
      tape: { part: 'neck', level: 0.857, label: k('guide.neck.tape') },
      markers: [{ n: 1, part: 'neck', level: 0.86, label: k('guide.neck.marker.0') }],
    },
  },
  {
    id: 'calf',
    keys: ['calfL', 'calfR'],
    name: k('guide.calf.name'),
    breathing: 'normal',
    breathingNote: k('guide.calf.breathingNote'),
    posture: [
      k('guide.calf.posture.0'),
    ],
    steps: [
      k('guide.calf.steps.0'),
      k('guide.calf.steps.1'),
      k('guide.calf.steps.2'),
      k('guide.calf.steps.3'),
    ],
    placement: k('guide.calf.placement'),
    mistakes: [
      k('guide.calf.mistakes.0'),
      k('guide.calf.mistakes.1'),
      k('guide.calf.mistakes.2'),
    ],
    tip: k('guide.calf.tip'),
    extra: [{ title: k('guide.calf.extra.title.0'), items: [k('guide.calf.extra.item.0')] }],
    illustration: {
      kind: 'tape',
      views: ['front', 'side'],
      tape: { part: 'legR', level: LEVEL.calf, label: k('guide.calf.tape') },
      markers: [{ n: 1, part: 'legR', level: LEVEL.calf, label: k('guide.calf.marker.0') }],
    },
  },
  {
    id: 'inseam',
    keys: ['inseam'],
    name: k('guide.inseam.name'),
    breathing: 'normal',
    breathingNote: k('guide.inseam.breathingNote'),
    posture: [
      k('guide.inseam.posture.0'),
      k('guide.inseam.posture.1'),
    ],
    steps: [
      k('guide.inseam.steps.0'),
      k('guide.inseam.steps.1'),
      k('guide.inseam.steps.2'),
      k('guide.inseam.steps.3'),
    ],
    placement: k('guide.inseam.placement'),
    mistakes: [
      k('guide.inseam.mistakes.0'),
      k('guide.inseam.mistakes.1'),
      k('guide.inseam.mistakes.2'),
    ],
    tip: k('guide.inseam.tip'),
    illustration: {
      kind: 'tape',
      views: ['front'],
      tape: { part: 'legR', level: LEVEL.crotch, to: LEVEL.floor, label: k('guide.inseam.tape') },
      markers: [
        { n: 1, part: 'legR', level: LEVEL.crotch, label: k('guide.inseam.marker.0') },
        { n: 2, part: 'legR', level: LEVEL.floor, label: k('guide.inseam.marker.1') },
      ],
    },
  },
  {
    id: 'height',
    keys: [],
    name: k('guide.height.name'),
    breathing: 'normal',
    breathingNote: k('guide.height.breathingNote'),
    posture: [
      k('guide.height.posture.0'),
      k('guide.height.posture.1'),
      k('guide.height.posture.2'),
    ],
    steps: [
      k('guide.height.steps.0'),
      k('guide.height.steps.1'),
      k('guide.height.steps.2'),
      k('guide.height.steps.3'),
    ],
    placement: k('guide.height.placement'),
    mistakes: [
      k('guide.height.mistakes.0'),
      k('guide.height.mistakes.1'),
      k('guide.height.mistakes.2'),
    ],
    tip: k('guide.height.tip'),
    illustration: {
      kind: 'height',
      views: ['side'],
      markers: [{ n: 1, part: 'head', level: 1, label: k('guide.height.marker.0') }],
    },
  },
  {
    id: 'weight',
    keys: [],
    name: k('guide.weight.name'),
    breathing: 'na',
    breathingNote: k('guide.weight.breathingNote'),
    posture: [
      k('guide.weight.posture.0'),
      k('guide.weight.posture.1'),
    ],
    steps: [
      k('guide.weight.steps.0'),
      k('guide.weight.steps.1'),
      k('guide.weight.steps.2'),
      k('guide.weight.steps.3'),
    ],
    placement: k('guide.weight.placement'),
    mistakes: [
      k('guide.weight.mistakes.0'),
      k('guide.weight.mistakes.1'),
      k('guide.weight.mistakes.2'),
    ],
    tip: k('guide.weight.tip'),
    illustration: {
      kind: 'scale',
      views: ['front'],
      markers: [{ n: 1, part: 'footL', level: 0, label: k('guide.weight.marker.0') }],
    },
  },
];

export const guideById = (id: string): Guide | undefined => GUIDES.find((g) => g.id === id);

/** Which guide explains a measurement field. */
export const guideForKey = (key: MeasureKey): Guide => {
  const g = GUIDES.find((x) => x.keys.includes(key));
  if (!g) throw new Error(`no guide for ${key}`);
  return g;
};

export const PREP: { title: L; items: L[] } = {
  title: k('guide.prep.item.0'),
  items: [
    k('guide.prep.item.1'),
    k('guide.prep.item.2'),
    k('guide.prep.item.3'),
    k('guide.prep.item.4'),
    k('guide.prep.item.5'),
    k('guide.prep.item.6'),
    k('guide.prep.item.7'),
  ],
};

export const BREATHING_LABEL: Record<Breathing, L> = {
  exhale: k('guide.breathing.exhale'),
  normal: k('guide.breathing.normal'),
  na: k('guide.breathing.na'),
};

/** Guide sentences that quote a distance, in centimetres. The text has `{n}` and `{unit}` placeholders filled from the measurement system. */
export const GUIDE_DISTANCES_CM: Record<string, number> = {
  'guide.thigh.tip': 15,
  'guide.inseam.posture.0': 20,
};
