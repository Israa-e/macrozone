import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, SharedValue, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { colors } from '@/styles/global';

const BARS = [0.45, 0.8, 1, 0.7, 0.9, 0.55, 0.35];
const ORB = 132;

function Bar({ vol, k, amp = 38, color }: { vol: SharedValue<number>; k: number; amp?: number; color?: string }) {
  const style = useAnimatedStyle(() => ({ height: 5 + vol.value * amp * k }));
  return <Animated.View style={[styles.bar, color ? { backgroundColor: color } : null, style]} />;
}

/** A small row of bars that follow the voice level, for inline use (the chat's recording bar). */
export function LevelBars({ vol }: { vol: SharedValue<number> }) {
  return (
    <View style={styles.mini}>
      {BARS.map((k, i) => (
        <Bar key={i} vol={vol} k={k} amp={24} color={colors.primary} />
      ))}
    </View>
  );
}

/** The pulsing orb with bars that follow the voice level (`vol` is 0 to 1). Shared by both voice engines. */
export default function VoiceOrb({ vol, label }: { vol: SharedValue<number>; label: string }) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.Never }), -1, false, undefined, ReduceMotion.Never);
  }, [pulse]);
  const ring = useAnimatedStyle(() => ({ opacity: 0.35 * (1 - pulse.value), transform: [{ scale: 1 + pulse.value * 0.55 + vol.value * 0.25 }] }));
  const orb = useAnimatedStyle(() => ({ transform: [{ scale: 1 + vol.value * 0.1 }] }));
  return (
    <View style={styles.orbBox} accessible accessibilityLabel={label} accessibilityLiveRegion='polite'>
      <Animated.View style={[styles.ring, ring]} />
      <Animated.View style={[styles.orb, orb]}>
        <View style={styles.bars}>
          {BARS.map((k, i) => (
            <Bar key={i} vol={vol} k={k} />
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  orbBox: { height: ORB * 1.7, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: ORB, height: ORB, borderRadius: ORB / 2, backgroundColor: colors.primaryBright },
  orb: { width: ORB, height: ORB, borderRadius: ORB / 2, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', shadowColor: colors.primary, shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  mini: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 32 },
  bars: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 48 },
  bar: { width: 5, borderRadius: 3, backgroundColor: colors.onPrimary },
});
