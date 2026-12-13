import { useCallback, useRef, useState } from 'react';
import { Camera, DEFAULT_CAMERA, VIEWS, ViewName, clampZoom } from '@/body/avatar';

export type ViewerCommand = { id: number; yaw?: number; zoom?: number };

/**
 * Camera for the 3D viewer. The viewer owns the animation and the touch gestures; this hook mirrors the reported
 * yaw/zoom (so the Front/Side/Back buttons highlight) and queues commands for the viewer. Same shape as `useCamera`.
 */
export function useViewerCamera() {
  const [camera, setReported] = useState<Camera>(DEFAULT_CAMERA);
  const [command, setCommand] = useState<ViewerCommand>({ id: 0 });
  const ref = useRef(camera);
  const send = useCallback((c: Omit<ViewerCommand, 'id'>) => setCommand((p) => ({ id: p.id + 1, ...c })), []);

  const report = useCallback((c: Camera) => {
    ref.current = c;
    setReported(c);
  }, []);

  return {
    camera,
    command,
    report,
    setCamera: (c: Camera) => send(c),
    goTo: (v: ViewName) => send({ yaw: VIEWS[v], zoom: ref.current.zoom }),
    reset: () => send({ yaw: DEFAULT_CAMERA.yaw, zoom: DEFAULT_CAMERA.zoom }),
    zoomBy: (f: number) => send({ yaw: ref.current.yaw, zoom: clampZoom(ref.current.zoom * f) }),
  };
}
export type ViewerCamera = ReturnType<typeof useViewerCamera>;
