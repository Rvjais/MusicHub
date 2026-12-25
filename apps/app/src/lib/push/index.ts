import type { SupabaseClient } from '@supabase/supabase-js';
import * as Device from 'expo-device';
import { AndroidImportance } from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import notify, { AndroidNotificationSetting } from 'react-native-notify-kit';
import { Linking, Platform } from 'react-native';
import { CallScreen } from '../../../modules/call-screen';
import { configureAndroidSosChannel, getExpoToken } from '../notifications';
import { CALL_PUSH_TASK, onNotificationEvent } from './background';
import { setPendingAction } from './pending';
import type { PushState } from './types';

export type { PushState } from './types';

let deviceToken: string | null = null;

async function createChannels(): Promise<void> {
  await configureAndroidSosChannel();
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('messages', {
    name: 'Messages',
    importance: AndroidImportance.HIGH,
    sound: 'default',
  });
  await Notifications.setNotificationChannelAsync('bookings', {
    name: 'Bookings',
    importance: AndroidImportance.HIGH,
    sound: 'default',
  });
}

export async function getPushState(): Promise<PushState> {
  const { status, canAskAgain } = await Notifications.getPermissionsAsync();
  if (status === 'granted') return deviceToken ? 'on' : 'open-only';
  return canAskAgain ? 'ask' : 'blocked';
}

/** Registers this phone. Only shows Android's question when `ask` is set. */
export async function turnOnPush(
  supabase: SupabaseClient,
  userId: string,
  ask: boolean
): Promise<PushState> {
  // Android only shows its question once a channel exists.
  await createChannels();
  const current = await Notifications.getPermissionsAsync();
  if (current.status !== 'granted') {
    if (!ask) return getPushState();
    const answer = await Notifications.requestPermissionsAsync();
    if (answer.status !== 'granted') return getPushState();
  }

  if (Platform.OS === 'android') {
    await Notifications.registerTaskAsync(CALL_PUSH_TASK).catch(() => null);
    try {
      const { data } = await Notifications.getDevicePushTokenAsync();
      if (typeof data === 'string') {
        const { error } = await supabase.rpc('register_push_device', {
          p_kind: 'fcm',
          p_token: data,
        });
        if (!error) deviceToken = data;
      }
    } catch {
      // This build has no Firebase file yet.
    }
  }

  // Keeps SOS alerts working on a server that hasn't been updated yet.
  if (Device.isDevice) {
    const expoToken = await getExpoToken();
    if (expoToken) {
      await supabase
        .from('profiles')
        .update({ expo_push_token: expoToken })
        .eq('id', userId);
    }
  }
  return getPushState();
}

/** Signing out: this phone must stop getting the account's notifications. */
export async function turnOffPush(supabase: SupabaseClient, userId: string): Promise<void> {
  if (deviceToken) {
    await supabase.rpc('remove_push_device', { p_token: deviceToken });
    deviceToken = null;
  }
  await supabase
    .from('profiles')
    .update({ expo_push_token: null, fcm_token: null })
    .eq('id', userId);
}

/** Notification taps, including the one that opened the app. */
export function listenForNotificationTaps(): () => void {
  const handled = new Set<string>();
  const open = (response: Notifications.NotificationResponse | null) => {
    if (!response || handled.has(response.notification.request.identifier)) return;
    handled.add(response.notification.request.identifier);
    const data = response.notification.request.content.data;
    // SOS alerts have their own handler.
    if (data?.type !== 'sos_alert' && typeof data?.url === 'string') {
      void setPendingAction({ kind: 'open', url: data.url });
    }
  };
  void Notifications.getLastNotificationResponseAsync()
    .then(open)
    .catch(() => {});
  const responses = Notifications.addNotificationResponseReceivedListener(open);

  let stop = () => {};
  if (Platform.OS === 'android') {
    stop = notify.onForegroundEvent((event) => void onNotificationEvent(event));
    void notify.getInitialNotification().then((initial) => {
      const callId = initial?.notification.data?.callId;
      const url = initial?.notification.data?.url;
      if (typeof callId === 'string') {
        if (initial?.pressAction.id === 'answer') void setPendingAction({ kind: 'answer', callId });
      } else if (typeof url === 'string') {
        void setPendingAction({ kind: 'open', url });
      }
    });
  }
  return () => {
    responses.remove();
    stop();
  };
}

export function openNotificationSettings(): void {
  void Linking.openSettings();
}

export interface RingingFix {
  id: string;
  label: string;
  open: () => void;
}

/** Phone settings that can stop a closed app from ringing. */
export async function getRingingFixes(): Promise<RingingFix[]> {
  if (Platform.OS !== 'android') return [];
  const fixes: RingingFix[] = [];
  const settings = await notify.getNotificationSettings();
  if (
    settings.android.fullScreenIntent === AndroidNotificationSetting.DISABLED ||
    CallScreen?.canShowOverLockScreen() === false
  ) {
    fixes.push({
      id: 'lock-screen',
      label: 'Show calls on the lock screen',
      open: () => CallScreen?.openLockScreenSettings(),
    });
  }
  if (await notify.isBatteryOptimizationEnabled()) {
    fixes.push({
      id: 'battery',
      label: "Don't let battery saver block calls",
      open: () => void notify.openBatteryOptimizationSettings(),
    });
  }
  if ((await notify.getPowerManagerInfo()).activity) {
    fixes.push({
      id: 'autostart',
      label: 'Allow MehfilAdda to start in the background',
      open: () => void notify.openPowerManagerSettings(),
    });
  }
  return fixes;
}

/** Hides the app behind the lock screen again once a call is over. */
export function leaveLockScreen(): void {
  CallScreen?.leaveLockScreen();
}

/** True while the lock screen is showing or the screen is off. */
export function isPhoneLocked(): boolean {
  return CallScreen?.isPhoneLocked() ?? false;
}

/** Browsers only. */
export function linkWebManifest(): void {}
