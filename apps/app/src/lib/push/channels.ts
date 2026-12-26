import {
  AndroidAudioContentType,
  AndroidAudioUsage,
  AndroidImportance,
  AndroidNotificationVisibility,
  deleteNotificationChannelAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';
import { Platform } from 'react-native';

/*
 * Android fixes a channel's sound when it is first created. To change one, give
 * the channel a new id, add the old id to RETIRED, and use the same id in
 * supabase/functions/_shared/push.ts. The sound files are built into the APK
 * (app.json > expo-notifications > sounds).
 */
export const CHANNEL = {
  calls: 'calls-2',
  missed: 'missed-calls-2',
  messages: 'messages-2',
  bookings: 'bookings-2',
  sos: 'sos-2',
} as const;

const RETIRED = ['incoming-calls', 'missed-calls', 'messages', 'bookings', 'sos-urgent-alerts'];

const NOTIFY_SOUND = 'mehfil_notify.wav';
const SOS_SOUND = 'mehfil_sos.wav';

/** Rings at the phone's ring volume, like a normal call, not notification volume. */
export async function createCallChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await setNotificationChannelAsync(CHANNEL.calls, {
    name: 'Incoming calls',
    importance: AndroidImportance.MAX,
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    sound: 'ringtone.wav',
    audioAttributes: {
      usage: AndroidAudioUsage.NOTIFICATION_RINGTONE,
      contentType: AndroidAudioContentType.SONIFICATION,
    },
    enableVibrate: true,
    vibrationPattern: [0, 800, 700, 800, 700],
  });
}

export async function createMissedCallChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await setNotificationChannelAsync(CHANNEL.missed, {
    name: 'Missed calls',
    importance: AndroidImportance.DEFAULT,
    sound: NOTIFY_SOUND,
  });
}

export async function createChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await createCallChannel();
  await createMissedCallChannel();
  await setNotificationChannelAsync(CHANNEL.messages, {
    name: 'Messages',
    importance: AndroidImportance.HIGH,
    sound: NOTIFY_SOUND,
  });
  await setNotificationChannelAsync(CHANNEL.bookings, {
    name: 'Bookings',
    importance: AndroidImportance.HIGH,
    sound: NOTIFY_SOUND,
  });
  await setNotificationChannelAsync(CHANNEL.sos, {
    name: 'Urgent SOS alerts',
    description: 'When an event manager urgently needs a replacement artist.',
    importance: AndroidImportance.MAX,
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    sound: SOS_SOUND,
    enableVibrate: true,
    vibrationPattern: [0, 350, 200, 350, 200, 500],
    lightColor: '#EA580C',
    bypassDnd: true,
  });
  for (const id of RETIRED) await deleteNotificationChannelAsync(id);
}
