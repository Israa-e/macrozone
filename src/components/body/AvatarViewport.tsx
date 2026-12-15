import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, View, LayoutChangeEvent } from 'react-native';
import Text from '@/components/Text';
import {
  Camera,
  DEFAULT_CAMERA,
  Shape,
  VIEWS,
  ViewName,
  clampZoom,
  dragYaw,
  lerpShape,
  nearestView,
  normalizeYaw,
  pinchZoom,
  sameShape,
  shortestTurn,
} from '@/body/avatar';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, radius, spacing, typography } from '@/styles/global';
import BodyFigure, { FigureTone } from './BodyFigure';

const ease = (t: number) => 1 - (1 - t) ** 3;

/** Moves toward the target shape over ~350 ms, so changed measurements morph instead of jumping. */
export function useSmoothShape(target: Shape, ms = 350): Shape {
  const [shape, setShape] = useState(target);
  const cur = useRef(target);
  useEffect(() => {
    if (sameShape(cur.current, target)) return;
    const from = cur.current;
    const t0 = Date.now();
    let raf = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - t0) / ms);
      const next = t >= 1 ? target : lerpShape(from, target, ease(t));
      cur.current = next;
      setShape(next);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return shape;
}

/** Camera state with drag-to-rotate, pinch-to-zoom, smooth jumps to front/side/back and reset. */
export function useCamera() {
  const [camera, setCamera] = useState<Camera>(DEFAULT_CAMERA);
  const ref = useRef(camera);
  useEffect(() => {
    ref.current = camera;
  }, [camera]);
  const anim = useRef(0);

  const stop = () => cancelAnimationFrame(anim.current);
  const animate = useCallback((yawTo: number, zoomTo: number) => {
    stop();
    const from = ref.current;
    const turn = shortestTurn(from.yaw, yawTo);
    const t0 = Date.now();
    const tick = () => {
      const t = Math.min(1, (Date.now() - t0) / 380);
      const e = ease(t);
      setCamera({ yaw: normalizeYaw(from.yaw + turn * e), zoom: from.zoom + (zoomTo - from.zoom) * e });
      if (t < 1) anim.current = requestAnimationFrame(tick);
    };
    anim.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => stop, []);

  return {
    camera,
    setCamera: (c: Camera) => {
      stop();
      setCamera(c);
    },
    goTo: (v: ViewName) => animate(VIEWS[v], ref.current.zoom),
    reset: () => animate(DEFAULT_CAMERA.yaw, DEFAULT_CAMERA.zoom),
    zoomBy: (f: number) => animate(ref.current.yaw, clampZoom(ref.current.zoom * f)),
  };
}

type CamApi = ReturnType<typeof useCamera>;

type Props = {
  shapes: { shape: Shape; label?: string; tone?: FigureTone }[];
  cam: CamApi;
  height?: number;
  detail?: 'high' | 'low';
};

const dist = (t: readonly { pageX: number; pageY: number }[]) => Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);

/** The touch area: one finger turns the body, two fingers zoom. Shows one body or several side by side. */
export default function AvatarViewport({ shapes, cam, height = 360, detail = 'high' }: Props) {
  const { tb, rtl } = useScanLang();
  const [width, setWidth] = useState(0);
  const camRef = useRef(cam);
  useEffect(() => {
    camRef.current = cam;
  });
  const gesture = useRef({ lastDx: 0, startDist: 0, startZoom: 1, pinching: false });

  // The refs below are only read inside the touch-event handlers (never during render).
  const pan = useMemo(
    () =>
      // eslint-disable-next-line react-hooks/refs
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          gesture.current = { lastDx: 0, startDist: 0, startZoom: camRef.current.camera.zoom, pinching: false };
        },
        onPanResponderMove: (e, g) => {
          const touches = e.nativeEvent.touches;
          const s = gesture.current;
          const c = camRef.current;
          if (touches.length >= 2) {
            const d = dist(touches);
            if (!s.pinching) {
              s.pinching = true;
              s.startDist = d;
              s.startZoom = c.camera.zoom;
            }
            c.setCamera({ yaw: c.camera.yaw, zoom: pinchZoom(s.startZoom, s.startDist, d) });
          } else {
            if (s.pinching) {
              s.pinching = false;
              s.lastDx = g.dx;
            }
            c.setCamera({ yaw: dragYaw(c.camera.yaw, g.dx - s.lastDx), zoom: c.camera.zoom });
            s.lastDx = g.dx;
          }
        },
      }),
    [],
  );

  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.floor(e.nativeEvent.layout.width));
  const n = shapes.length;
  const each = width / n;
  const viewName = nearestView(cam.camera.yaw);
  const viewLabel = tb(viewName === 'front' ? 'av.front' : viewName === 'side' ? 'av.side' : 'av.back');

  return (
    <View
      style={[styles.stage, { height }]}
      onLayout={onLayout}
      accessible
      accessibilityRole='adjustable'
      accessibilityLabel={tb('av.a11y', { view: viewLabel })}
      accessibilityActions={[{ name: 'increment', label: tb('av.zoomIn') }, { name: 'decrement', label: tb('av.zoomOut') }]}
      onAccessibilityAction={(e) => cam.zoomBy(e.nativeEvent.actionName === 'increment' ? 1.25 : 0.8)}
      {...pan.panHandlers}
    >
      <View style={[styles.previewPill, rtl ? { right: spacing.lg } : { left: spacing.lg }]} pointerEvents='none'>
        <Text style={styles.previewText}>{tb('av.preview3d')}</Text>
      </View>
      {width > 0 && (
        <View style={styles.row} pointerEvents='none'>
          {shapes.map((s, i) => (
            <View key={i} style={{ width: each }}>
              <BodyFigure shape={s.shape} yaw={cam.camera.yaw} zoom={cam.camera.zoom} width={each} height={height - (s.label ? 26 : 0)} detail={detail} tone={s.tone} />
              {s.label ? <Text style={[typography.label, styles.label]}>{s.label}</Text> : null}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function CtlBtn({ label, onPress, icon, text, active }: { label: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap; text?: string; active?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole='button' accessibilityLabel={label} accessibilityState={{ selected: !!active }} style={({ pressed }) => [styles.btn, active && styles.btnActive, pressed && { opacity: 0.8 }]}>
      {icon ? <Ionicons name={icon} size={20} color={active ? colors.onPrimary : colors.primary} /> : <Text style={[styles.btnText, active && { color: colors.onPrimary }]}>{text}</Text>}
    </Pressable>
  );
}

/** Front / side / back, zoom and reset buttons. */
export function AvatarControls({ cam }: { cam: CamApi }) {
  const { tb, row } = useScanLang();
  const v = nearestView(cam.camera.yaw);
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={[styles.controls, row]}>
        <CtlBtn label={tb('av.front')} text={tb('av.front')} onPress={() => cam.goTo('front')} active={v === 'front'} />
        <CtlBtn label={tb('av.side')} text={tb('av.side')} onPress={() => cam.goTo('side')} active={v === 'side'} />
        <CtlBtn label={tb('av.back')} text={tb('av.back')} onPress={() => cam.goTo('back')} active={v === 'back'} />
      </View>
      <View style={[styles.controls, row]}>
        <CtlBtn label={tb('av.zoomOut')} icon='remove' onPress={() => cam.zoomBy(0.8)} />
        <CtlBtn label={tb('av.zoomIn')} icon='add' onPress={() => cam.zoomBy(1.25)} />
        <CtlBtn label={tb('av.reset')} icon='refresh' onPress={cam.reset} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { backgroundColor: colors.lavenderSoft, borderRadius: radius.xl, borderWidth: 0, borderColor: colors.border, overflow: 'hidden', justifyContent: 'center' },
  row: { flexDirection: 'row' },
  previewPill: { position: 'absolute', top: spacing.lg, zIndex: 1, backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 4 },
  previewText: { color: colors.lavenderText, fontSize: 13, lineHeight: 18, fontWeight: '700' },
  label: { textAlign: 'center', paddingBottom: 4 },
  controls: { gap: spacing.sm },
  btn: { flex: 1, minHeight: 44, borderRadius: radius.pill, backgroundColor: colors.sageLight, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  btnActive: { backgroundColor: colors.primary },
  btnText: { color: colors.primary, fontWeight: '600', fontSize: 14 },
});
