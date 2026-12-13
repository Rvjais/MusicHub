import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Haptics from 'expo-haptics';
import {
  AndroidImportance,
  AndroidNotificationPriority,
  AndroidNotificationVisibility,
  addNotificationResponseReceivedListener,
  getDevicePushTokenAsync,
  getExpoPushTokenAsync,
  getLastNotificationResponseAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';
import type { SosAlert } from '@showwale/shared';
import { formatINR } from '@showwale/shared';

export const SOS_CHANNEL_ID = 'sos-urgent-alerts';

setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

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

export async function registerForPushNotificationsAsync(): Promise<{
  expoPushToken: string | null;
  fcmToken: string | null;
  status: string;
}> {
  if (Platform.OS === 'web') {
    return {
      expoPushToken: null,
      fcmToken: null,
      status: 'Web uses Supabase Realtime instant browser alerts',
    };
  }

  await configureAndroidSosChannel();

  if (!Device.isDevice) {
    return {
      expoPushToken: null,
      fcmToken: null,
      status: 'Emulator detected — physical Android device needed for FCM token',
    };
  }

  const { status: existingStatus } = await getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return {
      expoPushToken: null,
      fcmToken: null,
      status: 'Notification permission denied',
    };
  }

  const projectId =
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID ||
    Constants.expoConfig?.extra?.eas?.projectId;

  let expoPushToken: string | null = null;
  try {
    const tokenRes = await getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    expoPushToken = tokenRes.data;
  } catch {
    expoPushToken = null;
  }

  let fcmToken: string | null = null;
  if (Platform.OS === 'android') {
    try {
      const deviceToken = await getDevicePushTokenAsync();
      fcmToken = typeof deviceToken.data === 'string' ? deviceToken.data : null;
    } catch {
      fcmToken = null;
    }
  }

  return {
    expoPushToken,
    fcmToken,
    status: expoPushToken
      ? 'High-priority Android SOS push ready'
      : 'Local SOS channel active',
  };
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
  if (Platform.OS !== 'web') {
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
