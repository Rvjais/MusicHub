import { useRouter } from 'expo-router';
import { ArrowLeft, Bell, RefreshCw } from 'lucide-react-native';
import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { getInitials } from '@showwale/shared';
import { BrandLogo } from '@/components/BrandLogo';
import { useShowWale } from '@/context/ShowWaleContext';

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
    <View className="bg-white px-4 pt-3.5 pb-3.5 border-b border-[#E5EAF2]">
      <View className="max-w-5xl w-full self-center flex-row items-center justify-between gap-3">
        <View className="flex-row items-center gap-3 flex-1 min-w-0">
          {showBack ? (
            <Pressable
              onPress={() => router.back()}
              style={{ width: 36, height: 36, flexShrink: 0 }}
              className="rounded-full bg-[#F1F5F9] border border-[#E2E8F0] items-center justify-center active:opacity-75"
            >
              <ArrowLeft size={17} color="#0F172A" />
            </Pressable>
          ) : (
            <BrandLogo size={36} radius={10} />
          )}

          <View className="flex-1 min-w-0">
            <View className="flex-row items-center gap-2">
              <Text
                className="font-display text-base sm:text-lg font-extrabold text-[#0F172A] tracking-tight shrink"
                numberOfLines={1}
              >
                {title}
              </Text>
              <View
                className={`px-2 py-0.5 rounded-full flex-row items-center gap-1 shrink-0 ${
                  mode === 'supabase' ? 'bg-[#ECFDF5]' : 'bg-[#EEF4FF]'
                }`}
              >
                <View
                  className={`h-1.5 w-1.5 rounded-full ${
                    mode === 'supabase' ? 'bg-[#10B981]' : 'bg-[#1B5EFF]'
                  }`}
                />
                <Text
                  className={`text-[10px] font-bold ${
                    mode === 'supabase' ? 'text-[#047857]' : 'text-[#1B5EFF]'
                  }`}
                >
                  {mode === 'supabase' ? 'Live' : 'Demo'}
                </Text>
              </View>
            </View>
            {subtitle ? (
              <Text
                className="text-xs text-[#64748B] mt-0.5"
                numberOfLines={1}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        <View className="flex-row items-center gap-2 shrink-0">
          {mode === 'demo' && profile && (
            <Pressable
              onPress={() => void handleSwitchDemo()}
              className="flex-row items-center gap-1.5 rounded-full bg-[#EEF4FF] border border-[#C7D7FE] px-3 py-1.5 active:opacity-80"
            >
              <RefreshCw size={12} color="#1B5EFF" />
              <Text className="text-[11px] font-bold text-[#1B5EFF]">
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
                  borderColor: '#E2E8F0',
                  backgroundColor: '#EEF4FF',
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
                  <Text className="text-xs font-bold text-[#1B5EFF]">
                    {getInitials(profile.full_name)}
                  </Text>
                )}
              </Pressable>
            ) : (
              <View
                style={{ width: 36, height: 36 }}
                className="rounded-full bg-[#F1F5F9] border border-[#E2E8F0] items-center justify-center"
              >
                <Bell size={15} color="#64748B" />
              </View>
            ))}
        </View>
      </View>
    </View>
  );
}
