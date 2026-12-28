import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { voiceAvailable } from '@/services/recorder';
import { spacing } from '@/styles/global';
import ScanPromo from './ScanPromo';
import ChatPromo from './ChatPromo';
import VoicePromo from './VoicePromo';

/**
 * The ways to log a meal with AI: camera and voice side by side, then the Nomi chat.
 * Voice needs the native speech module, so where it is missing (Expo Go, unsupported devices) the camera card is shown alone, full width.
 */
export default function MealPromos({ avoidFab = true }: { avoidFab?: boolean }) {
  const [canVoice] = useState(() => voiceAvailable());
  return (
    <View style={styles.col}>
      {canVoice ? (
        <View style={styles.row}>
          <ScanPromo compact avoidFab={avoidFab} />
          <VoicePromo />
        </View>
      ) : (
        <ScanPromo avoidFab={avoidFab} />
      )}
      <ChatPromo />
    </View>
  );
}

const styles = StyleSheet.create({ col: { gap: spacing.md }, row: { flexDirection: 'row', gap: spacing.md, alignItems: 'stretch' } });
