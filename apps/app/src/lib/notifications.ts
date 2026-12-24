import Constants from 'expo-constants';
import * as Haptics from 'expo-haptics';
import {
  AndroidImportance,
  AndroidNotificationPriority,
  AndroidNotificationVisibility,
  addNotificationResponseReceivedListener,
  getExpoPushTokenAsync,
  getLastNotificationResponseAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { AppState, Platform } from 'react-native';
import type { SosAlert } from '@showwale/shared';
import { formatINR } from '@showwale/shared';

export const SOS_CHANNEL_ID = 'sos-urgent-alerts';

setNotificationHandler({
  // Asked only while the app is on screen. Whatever the server sends then is
  // already shown by the app itself (banners, call screen, SOS pop-up).
  handleNotification: async ({ request }) => {
    const show = (request.trigger as { type?: string } | null)?.type !== 'push';
    return {
      shouldShowBanner: show,
      shouldShowList: show,
      shouldPlaySound: show,
      shouldSetBadge: show,
    };
  },
});

let serverNotifies = false;

/** Set once this device gets notifications from the server. */
export function setServerNotifies(value: boolean): void {
  serverNotifies = value;
}

export async function configureAndroidSosChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await setNotificationChannelAsync(SOS_CHANNEL_ID, {
    name: 'Urgent SOS Artist Alerts',
    description:
      'High-priority instant alerts when an Event Manager broadcasts an emergency replacement gig in Punjab.',
    importance: AndroidImportance.MAX,
    vibrationPattern: [0, 350, 200, 350, 200, 500],
    lightColor: '#EA580C',
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    bypassDnd: true,
    enableVibrate: true,
    sound: 'default',
  });
}

export async function getExpoToken(): Promise<string | null> {
  const projectId =
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID ||
    Constants.expoConfig?.extra?.eas?.projectId;
  try {
    const { data } = await getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    return data;
  } catch {
    return null;
  }
}

export function subscribeToSosNotificationTaps(
  onSosTap: (sosId: string) => void
): () => void {
  if (Platform.OS === 'web') {
    return () => {};
  }

  const extractSosId = (data: Record<string, unknown> | undefined) => {
    if (!data || data.type !== 'sos_alert') return null;
    const raw = data.sos_id ?? data.sosId;
    return typeof raw === 'string' && raw.length > 0 ? raw : null;
  };

  let active = true;
  void getLastNotificationResponseAsync()
    .then((last) => {
      if (!active || !last) return;
      const sosId = extractSosId(
        last.notification.request.content.data as
          | Record<string, unknown>
          | undefined
      );
      if (sosId) onSosTap(sosId);
    })
    .catch(() => {});

  const subscription = addNotificationResponseReceivedListener((response) => {
    const sosId = extractSosId(
      response.notification.request.content.data as
        | Record<string, unknown>
        | undefined
    );
    if (sosId) onSosTap(sosId);
  });

  return () => {
    active = false;
    subscription.remove();
  };
}

export async function fireSosHapticsAndLocalAlert(alert: SosAlert): Promise<void> {
  // In the background the server's own notification covers it.
  const covered = serverNotifies && AppState.currentState !== 'active';
  if (Platform.OS !== 'web' && !covered) {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } catch {
      // Ignore if haptics unavailable
    }

    try {
      await scheduleNotificationAsync({
        content: {
          title: `🚨 URGENT SOS (${alert.city}): ${formatINR(alert.offered_price)}`,
          body: `${alert.required_category} needed at ${alert.venue_address}. Tap to accept immediately!`,
          sound: 'default',
          priority: AndroidNotificationPriority.MAX,
          data: { type: 'sos_alert', sosId: alert.id },
        },
        trigger: null,
      });
    } catch {
      // Ignore if local notifications permission wasn't granted
    }
  }
}
