import React from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

export interface TapProps extends Omit<PressableProps, 'style' | 'children'> {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** How small it gets while held down. Large cards use a value closer to 1. */
  pressScale?: number;
}

/**
 * Web version: a Pressable marked `data-tap`, which global.css shrinks a little
 * while it is held (react-native-web turns `dataSet` into data-* attributes).
 */
export function Tap({ pressScale = 0.96, ...rest }: TapProps) {
  const mark = { dataSet: { tap: pressScale > 0.97 ? 'soft' : '' } } as object;
  return <Pressable {...rest} {...mark} />;
}
