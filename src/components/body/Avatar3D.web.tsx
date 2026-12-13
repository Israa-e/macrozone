import { createElement, useCallback, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { buildSceneMessage, cameraMessage, parseViewerEvent } from '@/body/viewerProtocol';
import { VIEWER_HTML } from '@/viewer/viewerHtml';
import { colors, radius } from '@/styles/global';
import type { Avatar3DProps } from './Avatar3D';

/** Expo Web: the same bundled viewer in a sandboxed iframe, talking through postMessage. Nothing is fetched. */
export default function Avatar3D({ bodies, layout, cam, height, detail, onFail, onReady }: Avatar3DProps) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const ready = useRef(false);
  const known = useRef<string | null>(null);
  const failed = useRef(false);

  const fail = useCallback(
    (reason: string) => {
      if (failed.current) return;
      failed.current = true;
      onFail(reason);
    },
    [onFail],
  );
  const post = useCallback((m: string) => frame.current?.contentWindow?.postMessage(m, '*'), []);

  const scene = useMemo(() => bodies, [bodies]);
  const sendScene = useCallback(() => {
    const { message, topology } = buildSceneMessage(scene, layout, detail, known.current);
    known.current = topology;
    post(message);
  }, [scene, layout, detail, post]);

  useEffect(() => {
    if (ready.current) sendScene();
  }, [sendScene]);
  useEffect(() => {
    if (ready.current && cam.command.id > 0) post(cameraMessage(cam.command.yaw, cam.command.zoom));
  }, [cam.command, post]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const ev = parseViewerEvent(e.data);
      if (!ev) return;
      if (ev.t === 'ready') {
        ready.current = true;
        known.current = null;
        sendScene();
        onReady?.();
      } else if (ev.t === 'camera') cam.report({ yaw: ev.yaw, zoom: ev.zoom });
      else if (ev.t === 'error') fail(ev.reason);
    };
    window.addEventListener('message', onMsg);
    const timer = setTimeout(() => {
      if (!ready.current) fail('timeout');
    }, 10000);
    return () => {
      window.removeEventListener('message', onMsg);
      clearTimeout(timer);
      post('{"t":"dispose"}');
    };
    // the listener must see the latest sendScene/cam through refs; re-subscribing on each change would drop 'ready'
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={[styles.stage, { height }]}>
      {createElement('iframe', {
        ref: frame,
        srcDoc: VIEWER_HTML,
        // scripts only; no same-origin access, no navigation, no network is requested by the viewer
        sandbox: 'allow-scripts',
        title: '3D body avatar',
        style: { border: 0, width: '100%', height: '100%', background: 'transparent' },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, overflow: 'hidden' },
});
