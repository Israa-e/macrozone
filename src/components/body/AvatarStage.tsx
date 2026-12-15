import { useEffect } from 'react';
import { Detail } from '@/body/avatar';
import { Layout, ViewerBody } from '@/body/viewerProtocol';
import Avatar3D from './Avatar3D';
import ErrorBoundary from './ErrorBoundary';
import type { ViewerCamera } from './useViewerCamera';

// Imported normally, not lazily: with the body data the 3D module is several MB in development, and a separate
// lazy chunk of that size can fail to download from Metro ("Could not load bundle"). It is part of the main bundle.

type Props = {
  bodies: ViewerBody[];
  layout: Layout;
  cam: ViewerCamera;
  height: number;
  detail: Detail;
  onFail: (reason: string) => void;
  /** rendered instead of the 3D view when 3D is unavailable */
  fallback: React.ReactNode;
  failed: boolean;
};

export default function AvatarStage({ failed, fallback, onFail, ...rest }: Props) {
  if (failed) return <>{fallback}</>;
  return (
    <ErrorBoundary fallback={<FailNow onFail={onFail} fallback={fallback} />}>
      <Avatar3D {...rest} onFail={onFail} />
    </ErrorBoundary>
  );
}

// A render-time crash of the 3D module switches the whole screen to the flat figure.
function FailNow({ onFail, fallback }: { onFail: (r: string) => void; fallback: React.ReactNode }) {
  useEffect(() => onFail('render'), [onFail]);
  return <>{fallback}</>;
}
