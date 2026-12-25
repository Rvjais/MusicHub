import React from 'react';
import { Pressable, type PressableProps } from 'react-native';
import { GlassShine } from './GlassShine';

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
  return (
    <Pressable {...rest}>
      <GlassShine strength={material === 'tinted' ? 0.14 : 0.5} corner={corner} />
      {children}
    </Pressable>
  );
}
