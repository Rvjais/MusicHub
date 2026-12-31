import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { meshGradient, useAppTheme } from '@/theme/glass';

interface ScreenBackgroundProps {
  children: React.ReactNode;
  style?: ViewStyle;
  /** Hide the decorative color orbs (e.g. behind dense content). */
  plain?: boolean;
  /** For pages of a stack: the content fades up each time the page is shown. */
  animate?: boolean;
}

// Browsers only (see global.css). On phones the stack navigator moves the page.
const SCREEN_IN =
  Platform.OS === 'web' ? ({ dataSet: { screenIn: '' } } as object) : null;

/**
 * Full-bleed "Liquid Glass" backdrop: a soft blush→white→cream mesh gradient
 * with two low-opacity color orbs that give frosted surfaces something to
 * refract. Place once per screen, with the screen content as children.
 */
export function ScreenBackground({ children, style, plain, animate }: ScreenBackgroundProps) {
  const theme = useAppTheme();
  return (
    <View style={[styles.root, { backgroundColor: theme.page }, style]}>
      <LinearGradient
        colors={theme.mesh}
        locations={meshGradient.locations}
        start={meshGradient.start}
        end={meshGradient.end}
        style={StyleSheet.absoluteFill}
      />
      {!plain && (
        <>
          <LinearGradient
            colors={theme.orbA}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.orbTopRight}
          />
          <LinearGradient
            colors={theme.orbB}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.orbBottomLeft}
          />
        </>
      )}
      <View style={styles.content} {...(animate ? SCREEN_IN : null)}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFF8F9',
    // Browsers can still scroll a `hidden` box to reach a focused field, which
    // slid the whole page; `clip` can't be scrolled.
    overflow: Platform.OS === 'web' ? ('clip' as 'hidden') : 'hidden',
  },
  content: {
    flex: 1,
  },
  orbTopRight: {
    position: 'absolute',
    top: -160,
    right: -120,
    width: 420,
    height: 420,
    borderRadius: 999,
    opacity: 0.9,
  },
  orbBottomLeft: {
    position: 'absolute',
    bottom: -180,
    left: -140,
    width: 460,
    height: 460,
    borderRadius: 999,
    opacity: 0.9,
  },
});
