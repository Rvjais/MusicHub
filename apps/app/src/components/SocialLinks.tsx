import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { ACTIVE_SOCIAL_LINKS, type SocialPlatform } from '@showwale/shared';
import { shadow, useAppTheme } from '@/theme/glass';
import { tr } from '@/lib/i18n';

const PHONE =
  'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z';

/** 24×24 outline glyph for one platform, drawn in `color`. */
function Glyph({ platform, color }: { platform: SocialPlatform; color: string }) {
  const stroke = {
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  switch (platform) {
    case 'instagram':
      return (
        <>
          <Rect x={2} y={2} width={20} height={20} rx={5} {...stroke} />
          <Path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" {...stroke} />
          <Path d="M17.5 6.5h.01" {...stroke} />
        </>
      );
    case 'facebook':
      return (
        <Path
          d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"
          {...stroke}
        />
      );
    case 'youtube':
      return (
        <>
          <Path
            d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"
            {...stroke}
          />
          <Path d="m10 15 5-3-5-3z" {...stroke} />
        </>
      );
    case 'x':
      return (
        <Path
          transform="translate(2.4 2.4) scale(0.8)"
          fill={color}
          d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"
        />
      );
    case 'whatsapp':
      return (
        <>
          <Path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" {...stroke} />
          <Path transform="translate(7.3 6.9) scale(0.42)" fill={color} d={PHONE} />
        </>
      );
    case 'linkedin':
      return (
        <>
          <Path
            d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"
            {...stroke}
          />
          <Rect x={2} y={9} width={4} height={12} {...stroke} />
          <Circle cx={4} cy={4} r={2} {...stroke} />
        </>
      );
  }
}

/**
 * "Follow MehfilAdda" card with a round button per social profile.
 * The links live in packages/shared/src/social.ts; renders nothing until at
 * least one is filled in.
 */
export function SocialLinks() {
  const theme = useAppTheme();
  if (ACTIVE_SOCIAL_LINKS.length === 0) return null;

  return (
    <View
      className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-5 mb-4"
      style={shadow.md}
    >
      <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
        {tr('Follow MehfilAdda')}
      </Text>
      <Text className="mt-1 text-xs text-[#786C72] dark:text-[#A89BA1] leading-5">
        {tr('Stage reels, new artists and event updates.')}
      </Text>

      <View className="mt-3.5 flex-row flex-wrap gap-2.5">
        {ACTIVE_SOCIAL_LINKS.map((link) => (
          <Pressable
            key={link.platform}
            onPress={() => void Linking.openURL(link.url).catch(() => undefined)}
            accessibilityRole="link"
            accessibilityLabel={tr('MehfilAdda on {0}', tr(link.label))}
            accessibilityHint={tr('Opens outside the app')}
            hitSlop={4}
            className="h-11 w-11 items-center justify-center rounded-full border border-[#FFC9D3] dark:border-[#E11D48]/40 bg-[#FFF0F3] dark:bg-[#E11D48]/20 active:opacity-75"
          >
            <Svg width={20} height={20} viewBox="0 0 24 24">
              <Glyph platform={link.platform} color={theme.accentText} />
            </Svg>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
