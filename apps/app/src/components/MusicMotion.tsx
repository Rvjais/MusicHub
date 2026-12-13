import { Disc3 } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

const BAR_FACTORS = [0.45, 0.9, 0.6, 1, 0.5, 0.85, 0.35, 0.75, 0.95, 0.55];

function SingleBar({
  index,
  color,
  maxHeight,
}: {
  index: number;
  color: string;
  maxHeight: number;
}) {
  const scale = useSharedValue(0.3);

  useEffect(() => {
    const target = BAR_FACTORS[index % BAR_FACTORS.length];
    const duration = 420 + (index % 5) * 90;
    scale.value = withDelay(
      (index % 6) * 85,
      withRepeat(
        withTiming(target, {
          duration,
          easing: Easing.inOut(Easing.ease),
        }),
        -1,
        true
      )
    );
  }, [index, scale]);

  const animStyle = useAnimatedStyle(() => ({
    height: Math.max(4, Math.round(maxHeight * scale.value)),
  }));

  return (
    <Animated.View
      style={[
        {
          width: 3,
          borderRadius: 99,
          backgroundColor: color,
        },
        animStyle,
      ]}
    />
  );
}

export function AppAudioBars({
  bars = 8,
  color = '#1B5EFF',
  height = 20,
}: {
  bars?: number;
  color?: string;
  height?: number;
}) {
  return (
    <View
      style={{
        height,
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 3,
      }}
    >
      {Array.from({ length: bars }).map((_, idx) => (
        <SingleBar key={idx} index={idx} color={color} maxHeight={height} />
      ))}
    </View>
  );
}

export function SpinningDisc({
  size = 16,
  color = '#1B5EFF',
}: {
  size?: number;
  color?: string;
}) {
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 4800, easing: Easing.linear }),
      -1,
      false
    );
  }, [rotation]);

  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Animated.View style={style}>
      <Disc3 size={size} color={color} />
    </Animated.View>
  );
}

export function PulsingDot({
  size = 8,
  color = '#EF4444',
}: {
  size?: number;
  color?: string;
}) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(0.35, { duration: 750, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, [pulse]);

  const style = useAnimatedStyle(() => ({
    opacity: pulse.value,
    transform: [{ scale: 0.85 + pulse.value * 0.25 }],
  }));

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}

export function StageReveal({
  children,
  delayMs = 0,
}: {
  children: React.ReactNode;
  delayMs?: number;
}) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(14);

  useEffect(() => {
    opacity.value = withDelay(delayMs, withTiming(1, { duration: 320 }));
    translateY.value = withDelay(delayMs, withTiming(0, { duration: 320 }));
  }, [delayMs, opacity, translateY]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return <Animated.View style={style}>{children}</Animated.View>;
}
