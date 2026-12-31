import { BellRing, ChevronRight } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { AppState, Platform, Pressable, Text, View } from 'react-native';
import { useShowWale } from '@/context/ShowWaleContext';
import {
  forgetDevice,
  getDeviceToken,
  getRegisterError,
  getRingingFixes,
  openNotificationSettings,
  type PushState,
  type RingingFix,
} from '@/lib/push';
import { sendTestNotification, type TestResult } from '@/lib/push/notify';
import { getSupabaseClient } from '@/lib/supabase';
import { shadow } from '@/theme/glass';
import { tr } from '@/lib/i18n';

const STATUS: Record<PushState, [string, string]> = {
  on: ['On', 'You will hear about calls, messages, bookings and SOS shows on this device.'],
  'open-only': [
    'On while the app is open',
    'Keep MehfilAdda open to hear about calls and messages on this device.',
  ],
  ask: ['Off', 'Turn them on to hear about calls, messages and bookings.'],
  blocked: [
    'Blocked',
    Platform.OS === 'web'
      ? "Your browser is blocking them. Click the icon beside the web address, set Notifications to Allow, then reload."
      : 'Open your phone settings and allow notifications for MehfilAdda.',
  ],
  install: [
    'Not available in this tab',
    'On iPhone, tap Share, choose Add to Home Screen, then open MehfilAdda from there.',
  ],
  unsupported: [
    'Not supported',
    "This browser can't show notifications. You'll still see pop-ups while MehfilAdda is open.",
  ],
};

const TEST: Record<TestResult, string> = {
  sent: 'Close MehfilAdda now. A test notification comes in about 10 seconds.',
  offline: "The server couldn't be reached. Check your internet and try again.",
  not_registered: "This device isn't registered yet. Please try again in a minute.",
  gone: 'This device had an old registration. It is fixed now, please test again.',
  no_key: "The server can't send notifications yet: its Firebase key is missing.",
  bad_key: "The server can't send notifications: its Firebase key is not valid.",
  other_project: 'This app and the server belong to different Firebase projects.',
  refused: 'Google refused to deliver to this device.',
};

export function NotificationSettingsCard() {
  const { pushState, enablePushNotifications } = useShowWale();
  const [fixes, setFixes] = useState<RingingFix[]>([]);
  const [status, help] = STATUS[pushState];
  const [testing, setTesting] = useState(false);
  const [testNote, setTestNote] = useState<{ ok: boolean; text: string } | null>(null);
  const allowed = pushState === 'on' || pushState === 'open-only';

  useEffect(() => {
    if (!allowed) return;
    const check = () => void getRingingFixes().then(setFixes).catch(() => {});
    check();
    // They come back here after changing a phone setting.
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => listener.remove();
  }, [allowed]);

  const test = async () => {
    const supabase = getSupabaseClient();
    if (!supabase || testing) return;
    setTesting(true);
    setTestNote(null);
    if (!getDeviceToken()) await enablePushNotifications();
    const { result, detail } = await sendTestNotification(supabase, getDeviceToken());
    if (result === 'gone' || result === 'not_registered') {
      if (result === 'gone') await forgetDevice();
      await enablePushNotifications();
    }
    const why = result === 'not_registered' ? getRegisterError() : detail;
    setTestNote({ ok: result === 'sent', text: tr(TEST[result]) + (why ? ` (${why})` : '') });
    setTesting(false);
  };

  const button =
    pushState === 'ask'
      ? { label: tr('Turn on notifications'), onPress: () => void enablePushNotifications() }
      : pushState === 'blocked' && Platform.OS !== 'web'
        ? { label: tr('Open phone settings'), onPress: openNotificationSettings }
        : null;

  return (
    <View
      className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-5 mb-4"
      style={shadow.md}
    >
      <View className="flex-row items-center gap-2">
        <BellRing size={18} color="#F04E14" />
        <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
          {tr('Notifications')}
        </Text>
      </View>
      <Text className="mt-1.5 text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]">
        {tr(status)}
      </Text>
      <Text className="mt-1 text-xs text-[#786C72] dark:text-[#A89BA1] leading-5">{tr(help)}</Text>

      {button && (
        <Pressable
          onPress={button.onPress}
          accessibilityRole="button"
          className="mt-3 rounded-full border border-[#FFC9D3] dark:border-[#E11D48]/40 bg-[#FFF0F3] dark:bg-[#E11D48]/20 py-2.5 items-center active:opacity-80"
        >
          <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
            {tr(button.label)}
          </Text>
        </Pressable>
      )}

      {allowed && (
        <Pressable
          onPress={() => void test()}
          disabled={testing}
          accessibilityRole="button"
          className="mt-3 rounded-full border border-[#FFC9D3] dark:border-[#E11D48]/40 bg-[#FFF0F3] dark:bg-[#E11D48]/20 py-2.5 items-center active:opacity-80"
        >
          <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
            {testing ? tr('Checking...') : tr('Send a test notification')}
          </Text>
        </Pressable>
      )}
      {allowed && testNote && (
        <Text
          accessibilityLiveRegion="polite"
          className={`mt-2.5 text-xs font-semibold leading-5 ${
            testNote.ok
              ? 'text-[#1C1418] dark:text-[#F7F1F3]'
              : 'text-[#C2390A] dark:text-[#FFAE8C]'
          }`}
        >
          {testNote.text}
        </Text>
      )}

      {allowed && fixes.length > 0 && (
        <View className="mt-4 border-t border-[#EEE5E8] dark:border-white/10 pt-3">
          <Text className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]">
            {tr("If nothing arrives when the app is closed")}
          </Text>
          {fixes.map((fix) => (
            <Pressable
              key={fix.id}
              onPress={fix.open}
              accessibilityRole="button"
              className="flex-row items-center justify-between py-2.5 active:opacity-70"
            >
              <Text className="flex-1 text-xs text-[#594E54] dark:text-[#D9CDD2]">
                {tr(fix.label)}
              </Text>
              <ChevronRight size={15} color="#A89BA1" />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
