import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { brandGradient, palette, radius, shadow, useAppTheme } from '@/theme/glass';

type Variant = 'primary' | 'glass' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface GlassButtonProps {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
}

const SIZES: Record<Size, { py: number; px: number; font: number }> = {
  sm: { py: 9, px: 14, font: 12 },
  md: { py: 13, px: 18, font: 13 },
  lg: { py: 16, px: 22, font: 14 },
};

/** Primary = rose gradient pill; glass = frosted; danger = SOS flare. */
export function GlassButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  loading,
  disabled,
  fullWidth,
  style,
}: GlassButtonProps) {
  const theme = useAppTheme();
  const s = SIZES[size];
  const textColor =
    variant === 'glass' ? theme.ink : palette.white;

  const inner = (
    <View style={styles.row}>
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {icon}
          <Text
            style={[styles.label, { fontSize: s.font, color: textColor }]}
            numberOfLines={1}
          >
            {label}
          </Text>
          {iconRight}
        </>
      )}
    </View>
  );

  const pad: ViewStyle = { paddingVertical: s.py, paddingHorizontal: s.px };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        { borderRadius: radius.pill },
        fullWidth && styles.fullWidth,
        variant === 'primary' && shadow.brand,
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {variant === 'primary' ? (
        <LinearGradient
          colors={brandGradient.colors}
          start={brandGradient.start}
          end={brandGradient.end}
          style={[styles.base, pad, fullWidth && styles.fullWidth]}
        >
          {inner}
        </LinearGradient>
      ) : variant === 'danger' ? (
        <LinearGradient
          colors={['#FF7240', '#F04E14', '#D9420C']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.base, pad, fullWidth && styles.fullWidth]}
        >
          {inner}
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.base,
            pad,
            fullWidth && styles.fullWidth,
            {
              backgroundColor: theme.fill.strong,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: theme.hairline,
            },
          ]}
        >
          {inner}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  label: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  fullWidth: { width: '100%' },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
});
