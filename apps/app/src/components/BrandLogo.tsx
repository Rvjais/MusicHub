import React from 'react';
import { Image, View } from 'react-native';
import brandMark from '@/assets/images/brand-mark.png';

export function BrandLogo({
  size = 36,
  radius = 10,
}: {
  size?: number;
  radius?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        overflow: 'hidden',
        flexShrink: 0,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        backgroundColor: '#1B5EFF',
      }}
    >
      <Image
        source={brandMark}
        style={{ width: size, height: size }}
        resizeMode="cover"
      />
    </View>
  );
}
