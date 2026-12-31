import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePathname } from 'expo-router';
import { BellRing, ChevronRight } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { GlassPressable } from '@/components/glass';
import { useCalls } from '@/context/CallContext';
import { useShowWale } from '@/context/ShowWaleContext';
import { getRingingFixes, type RingingFix } from '@/lib/push';
import { shadow, useTabBarSpace } from '@/theme/glass';
import { tr } from '@/lib/i18n';

const KEY = 'mehfiladda-notifications-later';
const CLOSED_APP_KEY = 'mehfiladda-closed-app-help';
const ASK_AGAIN_MS = 7 * 86_400_000;

/**
 * Explains why before the phone or browser asks. Once someone refuses the real
 * question it can't be asked again, so it must never come as a surprise.
 *
 * Once allowed, it shows (one time) the phone settings that stop notifications
 * from reaching a closed app. Many phones have those on from the start.
 */
export function NotificationPrompt() {
  const { profile, pushState, enablePushNotifications } = useShowWale();
  const { view } = useCalls();
  const pathname = usePathname();
  const tabBarSpace = useTabBarSpace();
  const [due, setDue] = useState(false);
  const [fixes, setFixes] = useState<RingingFix[]>([]);

  useEffect(() => {
    void AsyncStorage.getItem(KEY).then((at) => setDue(Date.now() - Number(at ?? 0) > ASK_AGAIN_MS));
  }, []);

  const allowed = Boolean(profile) && (pushState === 'on' || pushState === 'open-only');
  useEffect(() => {
    if (!allowed) return;
    let mounted = true;
    const check = async () => {
      if (await AsyncStorage.getItem(CLOSED_APP_KEY)) return;
      const found = (await getRingingFixes()).filter((fix) => fix.closedApp);
      if (mounted) setFixes(found);
    };
    void check().catch(() => {});
    // Back from the phone's settings: drop what is solved.
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check().catch(() => {});
    });
    return () => {
      mounted = false;
      listener.remove();
    };
  }, [allowed]);

  const inTabs = /^\/(manager|performer)(\/|$)/.test(pathname);
  if (!profile || view || !inTabs) return null;

  if (allowed && fixes.length > 0) {
    const done = () => {
      setFixes([]);
      void AsyncStorage.setItem(CLOSED_APP_KEY, '1');
    };
    return (
      <PromptCard bottom={tabBarSpace + 12} title={tr('One more step')}>
        <Text className="mt-3 text-sm leading-5 text-[#786C72] dark:text-[#A89BA1]">
          {tr(
            'Your phone may stop notifications when MehfilAdda is closed. Open these settings and allow MehfilAdda.'
          )}
        </Text>
        {fixes.map((fix) => (
          <Pressable
            key={fix.id}
            onPress={fix.open}
            accessibilityRole="button"
            className="mt-2.5 flex-row items-center justify-between rounded-2xl border border-[#ECE3E6] dark:border-white/15 px-4 py-3 active:opacity-80"
          >
            <Text className="flex-1 text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]">
              {tr(fix.label)}
            </Text>
            <ChevronRight size={15} color="#A89BA1" />
          </Pressable>
        ))}
        <GlassPressable
          onPress={done}
          accessibilityRole="button"
          className="mt-4 rounded-full bg-[#E11D48] py-3 items-center active:opacity-85"
        >
          <Text className="text-xs font-bold text-white">{tr('Done')}</Text>
        </GlassPressable>
      </PromptCard>
    );
  }

  if (!due || pushState !== 'ask') return null;

  const later = () => {
    setDue(false);
    void AsyncStorage.setItem(KEY, String(Date.now()));
  };

  return (
    <PromptCard bottom={tabBarSpace + 12} title={tr('Know when someone calls')}>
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
    </PromptCard>
  );
}

function PromptCard({
  bottom,
  title,
  children,
}: {
  bottom: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, bottom, zIndex: 40 }}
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
            {title}
          </Text>
        </View>
        {children}
      </View>
    </View>
  );
}
