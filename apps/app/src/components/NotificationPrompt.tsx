import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePathname } from 'expo-router';
import { BellRing } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { GlassPressable } from '@/components/glass';
import { useCalls } from '@/context/CallContext';
import { useShowWale } from '@/context/ShowWaleContext';
import { shadow, useTabBarSpace } from '@/theme/glass';
import { tr } from '@/lib/i18n';

const KEY = 'mehfiladda-notifications-later';
const ASK_AGAIN_MS = 7 * 86_400_000;

/**
 * Explains why before the phone or browser asks. Once someone refuses the real
 * question it can't be asked again, so it must never come as a surprise.
 */
export function NotificationPrompt() {
  const { profile, pushState, enablePushNotifications } = useShowWale();
  const { view } = useCalls();
  const pathname = usePathname();
  const tabBarSpace = useTabBarSpace();
  const [due, setDue] = useState(false);

  useEffect(() => {
    void AsyncStorage.getItem(KEY).then((at) => setDue(Date.now() - Number(at ?? 0) > ASK_AGAIN_MS));
  }, []);

  const inTabs = /^\/(manager|performer)(\/|$)/.test(pathname);
  if (!due || !profile || pushState !== 'ask' || view || !inTabs) return null;

  const later = () => {
    setDue(false);
    void AsyncStorage.setItem(KEY, String(Date.now()));
  };

  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: tabBarSpace + 12, zIndex: 40 }}
    >
      <View
        className="self-center rounded-3xl border border-[#ECE3E6] dark:border-white/10 bg-white dark:bg-[#2D2428] p-5"
        style={{ ...shadow.md, width: '92%', maxWidth: 420 }}
      >
        <View className="flex-row items-center gap-3">
          <View className="h-10 w-10 rounded-2xl bg-[#FFF0F3] dark:bg-[#E11D48]/20 items-center justify-center">
            <BellRing size={18} color="#E11D48" />
          </View>
          <Text className="flex-1 font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
            {tr('Know when someone calls')}
          </Text>
        </View>
        <Text className="mt-3 text-sm leading-5 text-[#786C72] dark:text-[#A89BA1]">
          {tr(
            'Turn on notifications for calls, messages and bookings, even when MehfilAdda is closed.'
          )}
        </Text>
        <View className="mt-4 flex-row gap-2.5">
          <Pressable
            onPress={later}
            accessibilityRole="button"
            className="flex-1 rounded-full border border-[#ECE3E6] dark:border-white/15 py-3 items-center active:opacity-80"
          >
            <Text className="text-xs font-bold text-[#594E54] dark:text-[#D9CDD2]">
              {tr('Not now')}
            </Text>
          </Pressable>
          <GlassPressable
            onPress={() => {
              later();
              void enablePushNotifications();
            }}
            accessibilityRole="button"
            className="flex-1 rounded-full bg-[#E11D48] py-3 items-center active:opacity-85"
          >
            <Text className="text-xs font-bold text-white">{tr('Turn on')}</Text>
          </GlassPressable>
        </View>
      </View>
    </View>
  );
}
