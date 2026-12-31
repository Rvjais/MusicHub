import React from 'react';
import { Pressable } from 'react-native';
import { Tap } from '@/components/motion/Tap';
import { GlassLayer } from '@/components/liquid-glass/glass-layer';
import { useGlassReady } from '@/lib/glassReady.web';
import type { GlassPressableProps } from './GlassPressable';
import { GlassShine } from './GlassShine';

/** Marks the element as glass for the kit (react-native-web turns it into data-glass-host). */
const HOST = { dataSet: { glassHost: '' } } as object;

/**
 * Web version: coloured buttons are glass from the Liquid Glass UI kit, which
 * swells on hover and grows on press. The layer must be the first child.
 *
 * See-through (`clear`) glass is painted: the kit redraws a picture of the page
 * behind it while anything scrolls, which stutters.
 */
export function GlassPressable({
  children,
  material = 'tinted',
  corner,
  ...rest
}: GlassPressableProps) {
  const ready = useGlassReady();
  if (material === 'clear') {
    return (
      <Tap {...rest}>
        <GlassShine strength={0.3} corner={corner} />
        {children}
      </Tap>
    );
  }
  return (
    <Pressable {...rest} {...HOST}>
      {ready ? <GlassLayer material="tinted" surface="liquid" /> : null}
      {children}
    </Pressable>
  );
}
