import { Suspense, lazy, useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Text from '@/components/Text';
import { Detail } from '@/body/avatar';
import { Layout, ViewerBody } from '@/body/viewerProtocol';
import { useScanLang } from '@/components/scan/ScanLang';
import { colors, radius, typography } from '@/styles/global';
import ErrorBoundary from './ErrorBoundary';
import type { ViewerCamera } from './useViewerCamera';

// The 3D module (WebView + the bundled viewer, ~0.5 MB of text) is only loaded when this stage first renders.
const Avatar3D = lazy(() => import('./Avatar3D'));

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
  const { tb } = useScanLang();
  if (failed) return <>{fallback}</>;
  return (
    <ErrorBoundary fallback={<FailNow onFail={onFail} fallback={fallback} />}>
      <Suspense
        fallback={
          <View style={[styles.loading, { height: rest.height }]} accessibilityRole='progressbar'>
            <ActivityIndicator color={colors.primary} />
            <Text style={typography.caption}>{tb('goal.loading3d')}</Text>
          </View>
        }
      >
        <Avatar3D {...rest} onFail={onFail} />
      </Suspense>
    </ErrorBoundary>
  );
}

// A render-time crash of the 3D module switches the whole screen to the flat figure.
function FailNow({ onFail, fallback }: { onFail: (r: string) => void; fallback: React.ReactNode }) {
  useEffect(() => onFail('render'), [onFail]);
  return <>{fallback}</>;
}

const styles = StyleSheet.create({
  loading: { backgroundColor: colors.surface, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
});
