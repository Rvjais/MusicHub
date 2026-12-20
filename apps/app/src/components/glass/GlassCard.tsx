import { BlurView } from 'expo-blur';
import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type ViewStyle,
} from 'react-native';
import { radius, shadow, useAppTheme } from '@/theme/glass';

type Tone = 'card' | 'strong' | 'soft' | 'tinted';

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  tone?: Tone;
  /** Use a real backdrop blur (nav bars, headers, hero). Costly in long lists. */
  blur?: boolean;
  /** Corner radius token. */
  rounded?: keyof typeof radius;
  /** Depth shadow token, or null for flat. */
  elevation?: keyof typeof shadow | null;
  onPress?: PressableProps['onPress'];
  pressableProps?: PressableProps;
}

/**
 * Frosted translucent surface. Defaults to a performant translucent fill;
 * pass `blur` for a true backdrop-filter glass (works on web + iOS + Android).
 */
export function GlassCard({
  children,
  style,
  tone = 'card',
  blur = false,
  rounded = 'lg',
  elevation = 'sm',
  onPress,
  pressableProps,
}: GlassCardProps) {
  const theme = useAppTheme();
  const borderRadius = radius[rounded];
  const base: ViewStyle = {
    borderRadius,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.hairline,
    backgroundColor: theme.fill[tone],
    overflow: 'hidden',
  };
  const outer: ViewStyle[] = [
    { borderRadius },
    elevation ? shadow[elevation] : {},
    ...(Array.isArray(style) ? style : style ? [style] : []),
  ];

  const inner =
    blur && Platform.OS !== 'android' ? (
      <BlurView
        intensity={tone === 'strong' ? 40 : 28}
        tint={theme.blurTint}
        style={[base, { backgroundColor: theme.fill.soft }]}
      >
        <View style={[styles.topHighlight, { backgroundColor: theme.highlight }]} pointerEvents="none" />
        {children}
      </BlurView>
    ) : (
      <View style={base}>
        <View style={[styles.topHighlight, { backgroundColor: theme.highlight }]} pointerEvents="none" />
        {children}
      </View>
    );

  if (onPress || pressableProps) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [outer, pressed && styles.pressed]}
        {...pressableProps}
      >
        {inner}
      </Pressable>
    );
  }

  return <View style={outer}>{inner}</View>;
}

const styles = StyleSheet.create({
  topHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
  },
  pressed: {
    opacity: 0.92,
    transform: [{ scale: 0.994 }],
  },
});
