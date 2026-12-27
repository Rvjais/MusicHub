import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { ArrowLeft, Bell } from 'lucide-react-native';
import React from 'react';
import { Image, Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getInitials } from '@showwale/shared';
import { GlassPressable } from '@/components/glass';
import { BrandLogo } from '@/components/BrandLogo';
import { useShowWale } from '@/context/ShowWaleContext';
import { ThemeToggle } from '@/components/ThemeToggle';
import { CONTENT_MAX_WIDTH, useAppTheme } from '@/theme/glass';
import { tr } from '@/lib/i18n';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  rightElement?: React.ReactNode;
}

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  rightElement,
}: AppHeaderProps) {
  const router = useRouter();
  const theme = useAppTheme();
  const { profile } = useShowWale();
  const { width } = useWindowDimensions();
  // Android draws the app behind the status bar, so leave room for it.
  const insets = useSafeAreaInsets();
  // The narrowest phones drop the logo (the tab bar already says where you are).
  const tiny = width < 380;

  const openProfile = () => {
    if (!profile) return;
    router.push(
      profile.role === 'artist' ? '/performer/profile' : '/manager/profile'
    );
  };

  return (
    <BlurView
      intensity={Platform.OS === 'android' ? 0 : 36}
      tint={theme.blurTint}
      style={{
        paddingHorizontal: 16,
        paddingTop: insets.top + 14,
        paddingBottom: 14,
        borderBottomWidth: 0.5,
        borderBottomColor: theme.hairline,
        backgroundColor: theme.bar,
      }}
    >
      <View
        className="w-full self-center flex-row items-center justify-between gap-3"
        style={{ maxWidth: CONTENT_MAX_WIDTH }}
      >
        <View className="flex-row items-center gap-3 flex-1 min-w-0">
          {showBack ? (
            <GlassPressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel={tr('Go back')}
              style={{ width: 36, height: 36, flexShrink: 0 }}
              className="rounded-full bg-white dark:bg-[#2D2428] border border-[#ECE3E6] dark:border-white/10 items-center justify-center active:opacity-75"
            >
              <ArrowLeft size={17} color={theme.ink} />
            </GlassPressable>
          ) : tiny ? null : (
            <BrandLogo size={36} radius={10} />
          )}

          <View className="flex-1 min-w-0">
            <Text
              className={`font-display ${width < 340 ? "text-[15px]" : "text-base"} sm:text-lg font-extrabold text-[#1C1418] dark:text-[#F7F1F3] tracking-tight`}
              numberOfLines={1}
            >
              {tr(title)}
            </Text>
            {subtitle ? (
              <Text
                className="mt-0.5 text-xs text-[#786C72] dark:text-[#A89BA1]"
                numberOfLines={1}
              >
                {tr(subtitle)}
              </Text>
            ) : null}
          </View>
        </View>

        <View className="flex-row items-center gap-2 shrink-0">
          <ThemeToggle />
          {rightElement ||
            (profile ? (
              <Pressable
                onPress={openProfile}
                accessibilityRole="button"
                accessibilityLabel={tr('Open profile')}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  overflow: 'hidden',
                  borderWidth: 1,
                  borderColor: theme.hairline,
                  backgroundColor: theme.brandSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                className="active:opacity-80"
              >
                {profile.avatar_url ? (
                  <Image
                    source={{ uri: profile.avatar_url }}
                    style={{ width: 36, height: 36 }}
                    resizeMode="cover"
                  />
                ) : (
                  <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                    {getInitials(profile.full_name)}
                  </Text>
                )}
              </Pressable>
            ) : (
              <View
                style={{ width: 36, height: 36 }}
                className="rounded-full bg-[#F7F1F3] dark:bg-white/10 border border-[#ECE3E6] dark:border-white/10 items-center justify-center"
              >
                <Bell size={15} color="#786C72" />
              </View>
            ))}
        </View>
      </View>
    </BlurView>
  );
}
