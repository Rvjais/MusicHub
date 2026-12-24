import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleSheet, View, type PressableProps } from 'react-native';

export interface GlassPressableProps extends Omit<PressableProps, 'children'> {
  children?: React.ReactNode;
  /** `tinted` keeps the button's own background colour; `clear` shows the page through it. */
  material?: 'tinted' | 'clear';
  /** Corner radius of the button, so the shine follows it. Defaults to a pill. */
  corner?: number;
}

/**
 * A Pressable made of glass, for actions (not chips or rows).
 *
 * This is the Android/iOS version: a painted shine and rim over the button's
 * own colour. The web version (GlassPressable.web.tsx) uses the Liquid Glass UI
 * kit, whose WebGL renderer only exists in browsers.
 */
export function GlassPressable({
  children,
  material = 'tinted',
  corner = 999,
  ...rest
}: GlassPressableProps) {
  const shine = material === 'tinted' ? 0.3 : 0.5;
  return (
    <Pressable {...rest}>
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.clip, { borderRadius: corner }]}
      >
        <LinearGradient
          colors={[`rgba(255,255,255,${shine})`, 'rgba(255,255,255,0.04)', 'rgba(255,255,255,0.12)']}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={[StyleSheet.absoluteFill, styles.rim, { borderRadius: corner }]} />
      </View>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  rim: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' },
});
