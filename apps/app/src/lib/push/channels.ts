import {
  AndroidImportance,
  AndroidNotificationVisibility,
  deleteNotificationChannelAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';
import { Platform } from 'react-native';
import notify, {
  AndroidImportance as CallImportance,
  AndroidVisibility,
} from 'react-native-notify-kit';
import { CHANNEL } from './channelIds';

const RETIRED = [
  'incoming-calls',
  'calls-2',
  'calls-3',
  'missed-calls',
  'messages',
  'bookings',
  'sos-urgent-alerts',
];

const NOTIFY_SOUND = 'mehfil_notify.wav';
const SOS_SOUND = 'mehfil_sos.wav';

/**
 * Silent on purpose: modules/call-screen rings instead. Android stops a
 * notification's own sound as soon as the person touches the phone.
 */
export async function createCallChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await notify.createChannel({
    id: CHANNEL.calls,
    name: 'Incoming calls',
    importance: CallImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    vibration: false,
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
