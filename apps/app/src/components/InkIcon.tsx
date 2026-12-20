import type { LucideIcon } from 'lucide-react-native';
import React from 'react';
import { useAppTheme } from '@/theme/glass';

/** A lucide icon drawn in the theme's primary text colour (light or dark). */
export function InkIcon({ icon: Icon, size }: { icon: LucideIcon; size: number }) {
  const theme = useAppTheme();
  return <Icon size={size} color={theme.ink} />;
}
