import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { ArrowLeft, Bell, RefreshCw } from 'lucide-react-native';
import React from 'react';
import { Image, Platform, Pressable, Text, View } from 'react-native';
import { getInitials } from '@showwale/shared';
import { BrandLogo } from '@/components/BrandLogo';
import { useShowWale } from '@/context/ShowWaleContext';
import { ThemeToggle } from '@/components/ThemeToggle';
import { CONTENT_MAX_WIDTH, useAppTheme } from '@/theme/glass';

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
  const { mode, profile, switchDemoRole } = useShowWale();

  const handleSwitchDemo = async () => {
    await switchDemoRole();
    const nextPath =
      profile?.role === 'manager' ? '/performer' : '/manager';
    router.replace(nextPath);
  };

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
        paddingTop: 14,
        paddingBottom: 14,
        borderBottomWidth: 0.5,
        borderBottomColor: theme.hairline,
        backgroundColor: Platform.OS === 'android' ? theme.barSolid : theme.bar,
      }}
    >
      <View
        className="w-full self-center flex-row items-center justify-between gap-3"
        style={{ maxWidth: CONTENT_MAX_WIDTH }}
      >
        <View className="flex-row items-center gap-3 flex-1 min-w-0">
          {showBack ? (
            <Pressable
              onPress={() => router.back()}
              style={{ width: 36, height: 36, flexShrink: 0 }}
              className="rounded-full bg-[#F7F1F3] dark:bg-white/10 border border-[#ECE3E6] dark:border-white/10 items-center justify-center active:opacity-75"
            >
              <ArrowLeft size={17} color={theme.ink} />
            </Pressable>
          ) : (
            <BrandLogo size={36} radius={10} />
          )}

          <View className="flex-1 min-w-0">
            <View className="flex-row items-center gap-2">
              <Text
                className="font-display text-base sm:text-lg font-extrabold text-[#1C1418] dark:text-[#F7F1F3] tracking-tight shrink"
                numberOfLines={1}
              >
                {title}
              </Text>
              <View
                className={`px-2 py-0.5 rounded-full flex-row items-center gap-1 shrink-0 ${
                  mode === 'supabase' ? 'bg-[#ECFDF5] dark:bg-[#10B981]/15' : 'bg-[#FFF0F3] dark:bg-[#E11D48]/20'
                }`}
              >
                <View
                  className={`h-1.5 w-1.5 rounded-full ${
                    mode === 'supabase' ? 'bg-[#10B981]' : 'bg-[#E11D48]'
                  }`}
                />
                <Text
                  className={`text-[10px] font-bold ${
                    mode === 'supabase' ? 'text-[#047857] dark:text-[#6EE7B7]' : 'text-[#E11D48] dark:text-[#FF8FA5]'
                  }`}
                >
                  {mode === 'supabase' ? 'Live' : 'Demo'}
                </Text>
              </View>
            </View>
            {subtitle ? (
              <Text
                className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-0.5"
                numberOfLines={1}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        <View className="flex-row items-center gap-2 shrink-0">
          <ThemeToggle />
          {mode === 'demo' && profile && (
            <Pressable
              onPress={() => void handleSwitchDemo()}
              className="flex-row items-center gap-1.5 rounded-full bg-[#FFF0F3] dark:bg-[#E11D48]/20 border border-[#FFC9D3] dark:border-[#E11D48]/40 px-3 py-1.5 active:opacity-80"
            >
              <RefreshCw size={12} color="#E11D48" />
              <Text className="text-[11px] font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                {profile.role === 'manager' ? 'Switch Artist' : 'Switch Manager'}
              </Text>
            </Pressable>
          )}

          {rightElement ||
            (profile ? (
              <Pressable
                onPress={openProfile}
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
