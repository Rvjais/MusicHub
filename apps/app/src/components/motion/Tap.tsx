import { cssInterop } from 'nativewind';
import React from 'react';
import {
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

export interface TapProps extends Omit<PressableProps, 'style' | 'children'> {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** How small it gets while held down. Large cards use a value closer to 1. */
  pressScale?: number;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const SETTLE = Easing.bezier(0.2, 0.8, 0.2, 1);

/**
 * A Pressable that gives a little under the finger and springs back.
 *
 * This is the Android/iOS version. Browsers do the same with the transition in
 * global.css, so Tap.web.tsx is a plain Pressable.
 */
function TapBase({ style, onPressIn, onPressOut, pressScale = 0.96, ...rest }: TapProps) {
  const pressed = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * (1 - pressScale) }],
  }));

  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(event: GestureResponderEvent) => {
        pressed.value = withTiming(1, { duration: 90 });
        onPressIn?.(event);
      }}
      onPressOut={(event: GestureResponderEvent) => {
        pressed.value = withTiming(0, { duration: 200, easing: SETTLE });
        onPressOut?.(event);
      }}
      style={[style, animated]}
    />
  );
}

// Lets it take `className` like the Pressable it stands in for.
cssInterop(TapBase, { className: 'style' });

export const Tap = TapBase;
