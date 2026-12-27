import * as Updates from 'expo-updates';
import { RefreshCw, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassPressable } from '@/components/glass';
import { useCalls } from '@/context/CallContext';
import { shadow } from '@/theme/glass';
import { tr } from '@/lib/i18n';

const CHECK_EVERY_MS = 10 * 60_000;

const contentId = (manifest: unknown) =>
  (manifest as { extra?: { contentId?: string } } | undefined)?.extra?.contentId;

/**
 * New versions download by themselves and start the next time the app is opened.
 * The app can stay open for days, so this also looks whenever the person comes
 * back to it, and offers a restart once one is ready.
 */
export function UpdateBanner() {
  const insets = useSafeAreaInsets();
  const { view } = useCalls();
  const { isUpdatePending, downloadedUpdate } = Updates.useUpdates();
  const [dismissed, setDismissed] = useState<string | null>(null);

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    // The app already looks once by itself when it starts.
    let lastCheck = Date.now();
    const listener = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || Date.now() - lastCheck < CHECK_EVERY_MS) return;
      lastCheck = Date.now();
      void Updates.checkForUpdateAsync()
        .then((found) => (found.isAvailable ? Updates.fetchUpdateAsync() : null))
        // Offline, or this version needs a new APK.
        .catch(() => {});
    });
    return () => listener.remove();
  }, []);

  const next = downloadedUpdate?.manifest;
  const changed = !contentId(next) || contentId(next) !== contentId(Updates.manifest);
  // Never interrupt a call: restarting would drop it.
  if (!isUpdatePending || !changed || view || dismissed === (next?.id ?? '')) return null;

  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 92, zIndex: 40 }}
    >
      <View
        accessibilityRole="alert"
        className="self-center flex-row items-center gap-3 rounded-3xl border border-[#ECE3E6] dark:border-white/10 bg-white dark:bg-[#2D2428] p-3"
        style={{ ...shadow.md, width: '92%', maxWidth: 440 }}
      >
        <View className="h-10 w-10 rounded-2xl bg-[#FFF0F3] dark:bg-[#E11D48]/20 items-center justify-center">
          <RefreshCw size={18} color="#E11D48" />
        </View>
        <Text className="flex-1 text-sm font-bold text-[#1C1418] dark:text-[#F7F1F3]">
          {tr('A new version is ready')}
        </Text>
        <GlassPressable
          onPress={() => void Updates.reloadAsync().catch(() => {})}
          accessibilityRole="button"
          className="rounded-full bg-[#E11D48] px-4 py-2.5 active:opacity-85"
        >
          <Text className="text-xs font-bold text-white">{tr('Restart')}</Text>
        </GlassPressable>
        <Pressable
          onPress={() => setDismissed(next?.id ?? '')}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={tr('Later')}
          className="h-8 w-8 rounded-full items-center justify-center"
        >
          <X size={15} color="#A89BA1" />
        </Pressable>
      </View>
    </View>
  );
}
