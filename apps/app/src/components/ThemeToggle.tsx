import { Moon, Sun } from 'lucide-react-native';
import React from 'react';
import { Text, type ViewStyle } from 'react-native';
import { GlassPressable } from '@/components/glass';
import { setThemeMode, useAppTheme } from '@/theme/glass';
import { tr } from '@/lib/i18n';

interface ThemeToggleProps {
  /** Show a text label next to the icon (sidebar / settings rows). */
  label?: boolean;
  style?: ViewStyle;
}

/** Light ⇄ dark "Night Mehfil" switch. Saved on the device. */
export function ThemeToggle({ label = false, style }: ThemeToggleProps) {
  const theme = useAppTheme();
  const next = theme.isDark ? 'light' : 'dark';
  const Icon = theme.isDark ? Sun : Moon;

  return (
    <GlassPressable
      material="clear"
      onPress={() => setThemeMode(next)}
      accessibilityRole="button"
      accessibilityLabel={theme.isDark ? tr('Switch to light mode') : tr('Switch to dark mode')}
      className="active:opacity-80"
      style={[
        {
          height: 36,
          minWidth: 36,
          paddingHorizontal: label ? 14 : 0,
          borderRadius: 999,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 7,
          backgroundColor: theme.fill.soft,
          borderWidth: 1,
          borderColor: theme.hairline,
        },
        style,
      ]}
    >
      <Icon size={15} color={theme.isDark ? '#FFD45E' : theme.ink} />
      {label ? (
        <Text
          style={{
            color: theme.ink,
            fontSize: 12,
            fontWeight: '700',
            fontFamily: 'PlusJakartaSans_700Bold',
          }}
        >
          {theme.isDark ? tr('Light mode') : tr('Night Mehfil')}
        </Text>
      ) : null}
    </GlassPressable>
  );
}
