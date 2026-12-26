import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { getSpeech } from '@/services/speech';
import { spacing } from '@/styles/global';
import ScanPromo from './ScanPromo';
import VoicePromo from './VoicePromo';

/**
 * The two ways to log a meal with AI: camera and voice, side by side.
 * Voice needs the native speech module, so where it is missing (Expo Go, unsupported devices) the camera card is shown alone, full width.
 */
export default function MealPromos({ avoidFab = true }: { avoidFab?: boolean }) {
  const [canVoice] = useState(() => getSpeech() !== null);
  if (!canVoice) return <ScanPromo avoidFab={avoidFab} />;
  return (
    <View style={styles.row}>
      <ScanPromo compact avoidFab={avoidFab} />
      <VoicePromo />
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: spacing.md, alignItems: 'stretch' } });
