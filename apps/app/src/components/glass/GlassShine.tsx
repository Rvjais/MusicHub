import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';

/** Painted glass: a shine and a bright rim over whatever colour is underneath. */
export function GlassShine({ strength, corner = 999 }: { strength: number; corner?: number }) {
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.clip, { borderRadius: corner }]}
    >
      <LinearGradient
        colors={[`rgba(255,255,255,${strength})`, 'rgba(255,255,255,0.04)', 'rgba(255,255,255,0.12)']}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={[StyleSheet.absoluteFill, styles.rim, { borderRadius: corner }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  rim: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' },
});
