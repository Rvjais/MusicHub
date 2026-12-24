import React from 'react';
import { Switch } from '@/components/liquid-glass/controls/Switch';
import { palette, useAppTheme } from '@/theme/glass';
import type { GlassSwitchProps } from './GlassSwitch';

/** Web version: the knob swells into clear glass as it crosses the track. */
export function GlassSwitch({ value, onValueChange, label }: GlassSwitchProps) {
  const theme = useAppTheme();
  return (
    <span role="group" aria-label={label}>
      <Switch
        checked={value}
        onChange={onValueChange}
        label=""
        color={palette.brandStrong}
        theme={theme.isDark ? 'dark' : 'light'}
      />
    </span>
  );
}
