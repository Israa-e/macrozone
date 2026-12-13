import { ComponentType, Ref, useCallback, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView as RNWebView, WebViewMessageEvent } from 'react-native-webview';
import { Detail } from '@/body/avatar';
import { Layout, ViewerBody, buildSceneMessage, cameraMessage, parseViewerEvent } from '@/body/viewerProtocol';
import { VIEWER_HTML } from '@/viewer/viewerHtml';
import { colors, radius } from '@/styles/global';
import type { ViewerCamera } from './useViewerCamera';

type WebViewHandle = { injectJavaScript: (script: string) => void };
// react-native-webview's own prop type collapses to `never` under React 19 types (iOS/Android unions conflict),
// so the component is typed with only the props used here.
const WebView = RNWebView as unknown as ComponentType<{ ref?: Ref<WebViewHandle> } & Record<string, unknown>>;

export type Avatar3DProps = {
  bodies: ViewerBody[];
  layout: Layout;
  cam: ViewerCamera;
  height: number;
  detail: Detail;
  onFail: (reason: string) => void;
  onReady?: () => void;
};

const LOAD_TIMEOUT_MS = 10000;

/** Android / iOS: Three.js runs inside a WebView that loads only the bundled HTML (no network). */
export default function Avatar3D({ bodies, layout, cam, height, detail, onFail, onReady }: Avatar3DProps) {
  const web = useRef<WebViewHandle>(null);
  const ready = useRef(false);
  const known = useRef<string | null>(null);
  const loaded = useRef(false);
  const failed = useRef(false);

  const fail = useCallback(
    (reason: string) => {
      if (failed.current) return;
      failed.current = true;
      onFail(reason);
    },
    [onFail],
  );

  const post = useCallback((message: string) => {
    web.current?.injectJavaScript(`window.__mz(${JSON.stringify(message)});true;`);
  }, []);

  // the geometry is rebuilt only when the measurements (the bodies) change, never on an unrelated render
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
    const id = setTimeout(() => {
      if (!ready.current) fail('timeout');
    }, LOAD_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [fail]);

  useEffect(
    () => () => {
      if (ready.current) web.current?.injectJavaScript('window.__mz({"t":"dispose"});true;');
    },
    [],
  );

  const onMessage = (e: WebViewMessageEvent) => {
    const ev = parseViewerEvent(e.nativeEvent.data);
    if (!ev) return;
    if (ev.t === 'ready') {
      ready.current = true;
      known.current = null;
      sendScene();
      onReady?.();
    } else if (ev.t === 'camera') cam.report({ yaw: ev.yaw, zoom: ev.zoom });
    else if (ev.t === 'error') fail(ev.reason);
  };

  return (
    <View style={[styles.stage, { height }]}>
      <WebView
        ref={web}
        source={{ html: VIEWER_HTML }}
        originWhitelist={['about:*', 'data:*']}
        onShouldStartLoadWithRequest={() => {
          // the first load is our own HTML; nothing else may ever load
          if (loaded.current) return false;
          loaded.current = true;
          return true;
        }}
        onMessage={onMessage}
        onError={() => fail('webview')}
        onRenderProcessGone={() => fail('process-gone')}
        javaScriptEnabled
        domStorageEnabled={false}
        allowFileAccess={false}
        setSupportMultipleWindows={false}
        scrollEnabled={false}
        bounces={false}
        overScrollMode='never'
        nestedScrollEnabled
        androidLayerType='hardware'
        style={styles.web}
        containerStyle={styles.web}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, overflow: 'hidden' },
  web: { flex: 1, backgroundColor: 'transparent' },
});
