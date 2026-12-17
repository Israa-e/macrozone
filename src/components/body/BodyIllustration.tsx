import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import { PartId, ViewName, BodyModel } from '@/body/avatar';
import { GUIDE_FRAME, GuideModel, levelCm, outlineAt } from '@/body/guideGeometry';
import { GUIDE_HEIGHT_CM } from '@/body/guideProfile';
import { Guide } from '@/body/guide';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, figure, radius, spacing, typography } from '@/styles/global';
import Choice from '@/components/health/Choice';

const TAPE = figure.tape;
const TAPE_DARK = figure.tapeDark;
const FIG_H = 300;

// The pictures are renders of the same body as the 3D avatar (npm run guide:render).
const PICTURES: Record<GuideModel, Record<ViewName, number>> = {
  female: {
    front: require('../../../assets/guide/female-front.png'),
    side: require('../../../assets/guide/female-side.png'),
    back: require('../../../assets/guide/female-back.png'),
  },
  male: {
    front: require('../../../assets/guide/male-front.png'),
    side: require('../../../assets/guide/male-side.png'),
    back: require('../../../assets/guide/male-back.png'),
  },
};

/** Drawing space of one picture: pixels per centimetre and where a centimetre lands. */
type Ctx = { model: GuideModel; view: ViewName; scale: number; mapX: (cm: number) => number; mapY: (cm: number) => number };

const VIEW_LABEL: Record<ViewName, 'guide.viewFront' | 'guide.viewSide' | 'guide.viewBack'> = {
  front: 'guide.viewFront',
  side: 'guide.viewSide',
  back: 'guide.viewBack',
};

/**
 * Instruction illustration for one guide: the body model seen from the right angle(s), with the measuring tape drawn
 * at the anatomically correct height, numbered landmarks and a legend. Uses the same body model as the 3D avatar.
 */
export default function BodyIllustration({ guide, defaultModel }: { guide: Guide; defaultModel: BodyModel }) {
  const { lang, tb, row, text } = useScanLang();
  // the profile loads after the first render: follow it until the person picks a model themselves
  const [pick, setModel] = useState<BodyModel | null>(null);
  const model = pick ?? defaultModel;
  const il = guide.illustration;
  const name = guide.name[lang];
  const legend = [
    il.tape ? `${tb('guide.tapeLabel')}` : null,
    ...il.markers.map((m) => `${m.n}. ${m.label[lang]}`),
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <View style={styles.wrap}>
      <Choice
        options={[
          { value: 'female', label: tb('guide.modelFemale') },
          { value: 'male', label: tb('guide.modelMale') },
        ]}
        value={model}
        onChange={setModel}
        label={tb('guide.modelLabel')}
      />
      <View
        accessible
        accessibilityRole='image'
        accessibilityLabel={tb('guide.illustration', { name, legend })}
        style={[styles.stage, { flexDirection: 'row' }]}
      >
        {il.views.map((v) => (
          <View key={v} style={styles.fig}>
            <FigureView guide={guide} model={model} view={v} />
            <Text style={[typography.caption, styles.viewLabel]}>{tb(VIEW_LABEL[v])}</Text>
          </View>
        ))}
      </View>
      <View style={styles.legend}>
        {il.tape && (
          <View style={[styles.legendRow, row]}>
            <View style={styles.tapeSwatch} />
            <Text style={[typography.caption, styles.flex, text]}>{tb('guide.tapeLabel')}</Text>
          </View>
        )}
        {il.markers.map((m) => (
          <View key={m.n} style={[styles.legendRow, row]}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{m.n}</Text>
            </View>
            <Text style={[typography.caption, styles.flex, text]}>{m.label[lang]}</Text>
          </View>
        ))}
      </View>
      <Text style={[typography.caption, text]}>{tb('guide.profileNote')}</Text>
    </View>
  );
}

function FigureView({ guide, model, view }: { guide: Guide; model: GuideModel; view: ViewName }) {
  const [box, setBox] = useState(0);
  const il = guide.illustration;
  const w = box || 150;
  // the picture is as tall as FIG_H allows, or as wide as the space allows
  const scale = Math.min(FIG_H / (GUIDE_FRAME.top - GUIDE_FRAME.floor), w / (GUIDE_FRAME.halfWidth * 2));
  const picW = GUIDE_FRAME.halfWidth * 2 * scale;
  const picH = (GUIDE_FRAME.top - GUIDE_FRAME.floor) * scale;
  const ctx: Ctx = { model, view, scale, mapX: (cm) => picW / 2 + cm * scale, mapY: (cm) => (GUIDE_FRAME.top - cm) * scale };
  return (
    <View style={styles.flex} onLayout={(e) => setBox(Math.floor(e.nativeEvent.layout.width))}>
      <View style={{ width: picW, height: picH, alignSelf: 'center' }} pointerEvents='none'>
        <View style={[styles.shadow, { left: ctx.mapX(0) - 24 * scale, width: 48 * scale, top: ctx.mapY(0) - 4, height: 8 }]} />
        <Image source={PICTURES[model][view]} style={{ width: picW, height: picH }} resizeMode='contain' accessible={false} />
        {il.kind === 'tape' && il.tape && <Tape ctx={ctx} part={il.tape.part} level={il.tape.level} to={il.tape.to} />}
        {il.kind === 'tape' && il.markers.map((m) => <MarkerDot key={m.n} ctx={ctx} n={m.n} part={m.part} level={m.level} />)}
        {il.kind === 'height' && <HeightOverlay ctx={ctx} />}
        {il.kind === 'scale' && <ScaleOverlay ctx={ctx} />}
      </View>
    </View>
  );
}

function pointOn(ctx: Ctx, part: PartId, level: number) {
  const o = outlineAt(ctx.model, ctx.view, part, levelCm(ctx.model, part, level));
  if (!o) return null;
  return { x: ctx.mapX(o.x), y: ctx.mapY(levelCm(ctx.model, part, level)), w: o.w * ctx.scale, left: o.left };
}

/** The tape: a level band across the body at the right height, as wide as the body is there, with an arrow pointing at it. */
function Tape({ ctx, part, level, to }: { ctx: Ctx; part: PartId; level: number; to?: number }) {
  if (to !== undefined) return <LengthTape ctx={ctx} part={part} from={level} to={to} />;
  const p = pointOn(ctx, part, level);
  if (!p) return null;
  const w = p.w + 8;
  return (
    <>
      <View style={[styles.tape, { left: p.x - w / 2, top: p.y - 4, width: w }]} />
      <View style={{ position: 'absolute', left: p.left ? p.x + w / 2 + 2 : p.x - w / 2 - 20, top: p.y - 9 }}>
        <Ionicons name={p.left ? 'arrow-back' : 'arrow-forward'} size={18} color={TAPE_DARK} />
      </View>
    </>
  );
}

/** A tape laid lengthwise along the inside edge of a limb, from one height to another (inseam). */
function LengthTape({ ctx, part, from, to }: { ctx: Ctx; part: PartId; from: number; to: number }) {
  const a = pointOn(ctx, part, from);
  const b = pointOn(ctx, part, to);
  if (!a || !b) return null;
  // the inner edge faces the body axis: right of a leg drawn on the left, left of one drawn on the right
  const inner = (p: NonNullable<typeof a>) => (p.left ? p.x + p.w / 2 : p.x - p.w / 2);
  const x1 = inner(a);
  const x2 = inner(b);
  const dx = x2 - x1;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  return (
    <View
      style={[
        styles.lengthTape,
        { left: (x1 + x2) / 2 - 4, top: (a.y + b.y) / 2 - len / 2, height: len, transform: [{ rotate: `${Math.atan2(-dx, dy)}rad` }] },
      ]}
    />
  );
}

function MarkerDot({ ctx, n, part, level }: { ctx: Ctx; n: number; part: PartId; level: number }) {
  const p = pointOn(ctx, part, level);
  if (!p) return null;
  const edge = p.w / 2 + 4;
  const x = p.left ? p.x - edge - 16 : p.x + edge + 14;
  return (
    <>
      <View style={[styles.leader, { left: p.left ? p.x - edge : p.x + p.w / 2 - 2, width: edge - p.w / 2 + 14, top: p.y }]} />
      <View style={[styles.badge, styles.marker, { left: x - 9, top: p.y - 9 }]}>
        <Text style={styles.badgeText}>{n}</Text>
      </View>
    </>
  );
}

/** Wall behind the person, a ruler from the floor and a flat object resting on top of the head. */
function HeightOverlay({ ctx }: { ctx: Ctx }) {
  const H = GUIDE_HEIGHT_CM[ctx.model];
  const wallX = ctx.mapX(-11);
  const top = ctx.mapY(H);
  const floor = ctx.mapY(0);
  const ticks = Array.from({ length: Math.floor(H / 10) + 1 }, (_, i) => i * 10);
  return (
    <>
      <View style={[styles.wall, { left: wallX - 8, top: top - 14, height: floor - top + 14 }]} />
      {ticks.map((t) => (
        <View key={t} style={[styles.tick, { left: wallX, top: ctx.mapY(t), width: t % 50 === 0 ? 12 : 7 }]} />
      ))}
      <View style={[styles.book, { left: wallX, top: top - 6, width: 44 }]} />
      <View style={[styles.floor, { top: floor, left: 4, right: 4 }]} />
      <View style={[styles.markerAt, { left: wallX + 48, top: top - 13 }]}>
        <View style={[styles.badge, styles.marker]}>
          <Text style={styles.badgeText}>1</Text>
        </View>
      </View>
    </>
  );
}

function ScaleOverlay({ ctx }: { ctx: Ctx }) {
  const floor = ctx.mapY(0);
  const w = 46 * ctx.scale;
  return (
    <>
      <View style={[styles.scale, { left: ctx.mapX(0) - w / 2, top: floor - 2, width: w }]}>
        <View style={styles.scaleDisplay} />
      </View>
      <View style={[styles.badge, styles.marker, { left: ctx.mapX(0) + w / 2 + 4, top: floor - 2 }]}>
        <Text style={styles.badgeText}>1</Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  shadow: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(30,42,34,0.10)' },
  flex: { flex: 1, minWidth: 0 },
  stage: { backgroundColor: colors.surfaceMuted, borderRadius: radius.lg, padding: spacing.sm, gap: spacing.sm, alignItems: 'flex-start' },
  fig: { flex: 1, minWidth: 0, alignItems: 'center' },
  viewLabel: { marginTop: 2 },
  legend: { gap: spacing.sm },
  legendRow: { alignItems: 'center', gap: spacing.sm },
  tapeSwatch: { width: 22, height: 8, borderRadius: 4, backgroundColor: TAPE, borderBottomWidth: 2, borderBottomColor: TAPE_DARK },
  badge: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: colors.onPrimary, fontSize: 12, fontWeight: '700' },
  marker: { position: 'absolute', borderWidth: 1.5, borderColor: colors.surface },
  markerAt: { position: 'absolute' },
  leader: { position: 'absolute', height: 1.5, backgroundColor: colors.primary, opacity: 0.6 },
  tape: { position: 'absolute', height: 8, borderRadius: 4, backgroundColor: TAPE, borderBottomWidth: 2, borderBottomColor: TAPE_DARK },
  lengthTape: { position: 'absolute', width: 8, borderRadius: 4, backgroundColor: TAPE, borderRightWidth: 2, borderRightColor: TAPE_DARK },
  wall: { position: 'absolute', width: 8, backgroundColor: figure.wall, borderRadius: 2 },
  tick: { position: 'absolute', height: 1, backgroundColor: colors.textSecondary },
  book: { position: 'absolute', height: 6, borderRadius: 2, backgroundColor: colors.primary },
  floor: { position: 'absolute', height: 2, backgroundColor: colors.border },
  scale: { position: 'absolute', height: 10, borderRadius: 4, backgroundColor: figure.wall, alignItems: 'center', justifyContent: 'center' },
  scaleDisplay: { width: 14, height: 4, borderRadius: 1, backgroundColor: colors.primary },
});
