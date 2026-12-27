import React from 'react';
import { Switch } from 'react-native';
import { palette } from '@/theme/glass';
import { tr } from '@/lib/i18n';

export interface GlassSwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  label: string;
}

/** On/off switch. Native platforms use the system switch; web uses the glass one. */
export function GlassSwitch({ value, onValueChange, label }: GlassSwitchProps) {
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      accessibilityLabel={tr(label)}
      trackColor={{ false: '#DACFD4', true: palette.brandStrong }}
      thumbColor="#FFFFFF"
    />
  );
}
