import React, { useEffect, useState } from 'react';
import { Animated, Easing, View, type ViewStyle } from 'react-native';
import { BrandLogo } from '@/components/BrandLogo';
import { AppAudioBars } from '@/components/MusicMotion';
import { dropShadow, palette, radius, useAppTheme } from '@/theme/glass';
import { tr } from '@/lib/i18n';

/** A single shimmering placeholder block (glass-tinted). */
export function GlassSkeleton({
  width,
  height = 14,
  rounded = radius.sm,
  style,
}: {
  width?: number | `${number}%`;
  height?: number;
  rounded?: number;
  style?: ViewStyle;
}) {
  const theme = useAppTheme();
  const shimmer = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(shimmer, {
        toValue: 1,
        duration: 1100,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [shimmer]);

  const opacity = shimmer.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.45, 0.85, 0.45],
  });

  return (
    <Animated.View
      style={[
        {
          width: width ?? '100%',
          height,
          borderRadius: rounded,
          backgroundColor: theme.skeleton,
          opacity,
        },
        style,
      ]}
    />
  );
}

/** Cohesive branded loading screen used while the session boots. */
export function BrandedLoader({ label = tr('Loading your Punjab stage…') }: { label?: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <View
        className="items-center rounded-3xl bg-white/70 dark:bg-white/[0.08] border border-white/60 dark:border-white/10 px-8 py-7"
        style={dropShadow({
          shadowColor: '#2D2428',
          shadowOpacity: 0.1,
          shadowRadius: 24,
          shadowOffset: { width: 0, height: 14 },
        })}
      >
        <BrandLogo size={56} radius={16} />
        <View style={{ height: 14 }} />
        <AppAudioBars bars={9} height={22} color={palette.brandStrong} />
        <View style={{ height: 16 }} />
        <GlassSkeleton width={160} height={10} />
        <View style={{ height: 8 }} />
        <GlassSkeleton width={110} height={10} />
      </View>
    </View>
  );
}
