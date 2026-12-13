import { ReactNode } from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { motion } from '@/styles/global';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Scale while pressed. */
  to?: number;
};

/** Pressable with a springy press-down. The one place button press feedback is implemented. */
export default function PressableScale({ children, style, to = 0.96, onPressIn, onPressOut, disabled, ...rest }: Props) {
  const reduce = useReducedMotion();
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    // The press target itself scales, so layout styles (flex, width...) apply to the real touchable.
    <AnimatedPressable
      {...rest}
      style={[style, anim]}
      disabled={disabled}
      onPressIn={(e) => {
        if (!reduce) s.set(withSpring(to, motion.spring));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        s.set(withSpring(1, motion.spring));
        onPressOut?.(e);
      }}
    >
      {children}
    </AnimatedPressable>
  );
}
