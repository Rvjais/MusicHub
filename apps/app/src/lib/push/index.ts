import type { SupabaseClient } from '@supabase/supabase-js';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import notify, { AndroidNotificationSetting } from 'react-native-notify-kit';
import { Linking, Platform } from 'react-native';
import { CallScreen } from '../../../modules/call-screen';
import { getExpoToken } from '../notifications';
import { CALL_PUSH_TASK, onNotificationEvent } from './background';
import { createChannels } from './channels';
import { setPendingAction } from './pending';
import type { PushState } from './types';

export type { PushState } from './types';

let deviceToken: string | null = null;
let registerError: string | null = null;

/** What the server knows this phone by, once it is registered. */
export const getDeviceToken = (): string | null => deviceToken;

/** Why registering this phone failed, in the phone's own words. */
export const getRegisterError = (): string | null => registerError;

export async function getPushState(): Promise<PushState> {
  const { status, canAskAgain } = await Notifications.getPermissionsAsync();
  if (status === 'granted') return deviceToken ? 'on' : 'open-only';
  return canAskAgain ? 'ask' : 'blocked';
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Google is sometimes not reachable just after the app starts, so try again. */
async function registerPhone(supabase: SupabaseClient): Promise<void> {
  for (const pause of [0, 2000, 6000]) {
    if (pause) await wait(pause);
    try {
      const { data } = await Notifications.getDevicePushTokenAsync();
      const { error } = await supabase.rpc('register_push_device', {
        p_kind: 'fcm',
        p_token: String(data),
      });
      if (!error) {
        deviceToken = String(data);
        registerError = null;
        return;
      }
      registerError = error.message;
    } catch (err) {
      registerError = err instanceof Error ? err.message : String(err);
    }
  }
}

let registering: Promise<void> | null = null;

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
    registering ??= registerPhone(supabase).finally(() => {
      registering = null;
    });
    await registering;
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

/** Google says this phone's address is dead: the next registration gets a new one. */
export async function forgetDevice(): Promise<void> {
  deviceToken = null;
  await Notifications.unregisterForNotificationsAsync().catch(() => {});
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

/** Google sometimes gives a phone a new address; the old one then stops working. */
export function onNewDeviceToken(changed: () => void): () => void {
  const listener = Notifications.addPushTokenListener(({ data }) => {
    if (deviceToken && String(data) !== deviceToken) changed();
  });
  return () => listener.remove();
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
  /** Needed for every notification, not only calls. */
  closedApp?: boolean;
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
      label: "Don't let battery saver block notifications",
      closedApp: true,
      open: () => void notify.openBatteryOptimizationSettings().catch(openNotificationSettings),
    });
  }
  if ((await notify.getPowerManagerInfo()).activity) {
    fixes.push({
      id: 'autostart',
      label: 'Allow MehfilAdda to start in the background',
      closedApp: true,
      open: () => void notify.openPowerManagerSettings().catch(openNotificationSettings),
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

/** The person pressed the power button, or the screen went dark by itself. */
export function isScreenOff(): boolean {
  return CallScreen?.isScreenOff() ?? false;
}

/** Browsers only. */
export function linkWebManifest(): void {}
