import React from 'react';
import { Tap, type TapProps } from '@/components/motion/Tap';
import { GlassShine } from './GlassShine';

export interface GlassPressableProps extends TapProps {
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
 * own colour, and it gives a little while held. The web version
 * (GlassPressable.web.tsx) uses the Liquid Glass UI kit, whose WebGL renderer
 * only exists in browsers.
 */
export function GlassPressable({
  children,
  material = 'tinted',
  corner = 999,
  ...rest
}: GlassPressableProps) {
  return (
    <Tap {...rest}>
      <GlassShine strength={material === 'tinted' ? 0.14 : 0.5} corner={corner} />
      {children}
    </Tap>
  );
}
