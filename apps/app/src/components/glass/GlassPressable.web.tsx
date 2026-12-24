import React from 'react';
import { Pressable } from 'react-native';
import { GlassLayer } from '@/components/liquid-glass/glass-layer';
import { useGlassReady } from '@/lib/glassReady.web';
import type { GlassPressableProps } from './GlassPressable';

/** Marks the element as glass for the kit (react-native-web turns it into data-glass-host). */
const HOST = { dataSet: { glassHost: '' } } as object;

/**
 * Web version: real refracting glass from the Liquid Glass UI kit. It swells on
 * hover, grows on press and can be pulled. The layer must be the first child.
 */
export function GlassPressable({
  children,
  material = 'tinted',
  corner: _corner,
  ...rest
}: GlassPressableProps) {
  const ready = useGlassReady();
  return (
    <Pressable {...rest} {...HOST}>
      {ready ? (
        <GlassLayer
          material={material}
          surface="liquid"
          tint={material === 'clear' ? 0.3 : undefined}
        />
      ) : null}
      {children}
    </Pressable>
  );
}
