import { ChevronDown } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

export { Tap, type TapProps } from './Tap';

/** Quick at the start, soft at the end: how things in the app open and settle. */
export const EASE_OUT = Easing.bezier(0.2, 0.8, 0.2, 1);

/**
 * Runs from 0 to 1 while `open` and back again, and reports `shown` until the
 * way back has finished, so content can stay on screen while it closes.
 */
export function useOpenProgress(
  open: boolean,
  duration = 220
): { shown: boolean; progress: SharedValue<number> } {
  const progress = useSharedValue(open ? 1 : 0);
  const [wasOpen, setWasOpen] = useState(open);
  const [closing, setClosing] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    setClosing(!open);
  }

  useEffect(() => {
    const time = open ? duration : Math.round(duration * 0.75);
    progress.value = withTiming(open ? 1 : 0, { duration: time, easing: EASE_OUT });
    if (!closing) return;
    const timer = setTimeout(() => setClosing(false), time);
    return () => clearTimeout(timer);
  }, [open, closing, duration, progress]);

  return { shown: open || closing, progress };
}

/**
 * Opens and closes its content by growing and shrinking, so whatever is below
 * slides out of the way instead of jumping. Used for dropdowns and filters.
 */
export function Expand({
  open,
  children,
  style,
}: {
  open: boolean;
  children: React.ReactNode;
  /** For the content, e.g. the gap above it. */
  style?: StyleProp<ViewStyle>;
}) {
  const { shown, progress } = useOpenProgress(open);
  const height = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({
    height: height.value * progress.value,
    opacity: progress.value,
  }));

  if (!shown) return null;
  return (
    <Animated.View style={[styles.clip, animated]} pointerEvents={open ? 'auto' : 'none'}>
      {/* Out of the flow, so it keeps its full height while the box around it grows. */}
      <View
        style={[styles.measured, style]}
        onLayout={(event) => {
          height.value = event.nativeEvent.layout.height;
        }}
      >
        {children}
      </View>
    </Animated.View>
  );
}

/** A floating panel (menu, city list) that fades and drops into place. */
export function PopIn({
  open,
  children,
  style,
}: {
  open: boolean;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { shown, progress } = useOpenProgress(open, 200);
  const animated = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (progress.value - 1) * 10 }, { scale: 0.97 + progress.value * 0.03 }],
  }));

  if (!shown) return null;
  return (
    <Animated.View style={[style, animated]} pointerEvents={open ? 'auto' : 'none'}>
      {children}
    </Animated.View>
  );
}

/** The dimmed layer behind a floating panel. Tapping it closes the panel. */
export function Scrim({
  open,
  onPress,
  label,
}: {
  open: boolean;
  onPress: () => void;
  label: string;
}) {
  const { shown, progress } = useOpenProgress(open, 200);
  const animated = useAnimatedStyle(() => ({ opacity: progress.value }));

  if (!shown) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, animated]}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
      />
    </Animated.View>
  );
}

/** The arrow on a dropdown: turns over while the dropdown is open. */
export function TurnArrow({
  open,
  size = 16,
  color = '#A89BA1',
}: {
  open: boolean;
  size?: number;
  color?: string;
}) {
  const turn = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    turn.value = withTiming(open ? 1 : 0, { duration: 220, easing: EASE_OUT });
  }, [open, turn]);
  const animated = useAnimatedStyle(() => ({
    transform: [{ rotate: `${turn.value * 180}deg` }],
  }));

  return (
    <Animated.View style={animated}>
      <ChevronDown size={size} color={color} />
    </Animated.View>
  );
}

/** Fades its content in from slightly below, once, when it first appears. */
export function Reveal({
  children,
  delayMs = 0,
  style,
}: {
  children: React.ReactNode;
  delayMs?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const progress = useSharedValue(0);
  useEffect(() => {
    const timer = setTimeout(() => {
      progress.value = withTiming(1, { duration: 320, easing: EASE_OUT });
    }, delayMs);
    return () => clearTimeout(timer);
  }, [delayMs, progress]);
  const animated = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 12 }],
  }));

  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  measured: { position: 'absolute', left: 0, right: 0, top: 0 },
  scrim: { backgroundColor: 'rgba(28,20,24,0.28)' },
});
