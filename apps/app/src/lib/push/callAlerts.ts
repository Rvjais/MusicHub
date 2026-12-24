import notify, {
  AndroidCategory,
  AndroidForegroundServiceType,
  AndroidImportance,
  AndroidVisibility,
} from 'react-native-notify-kit';
import { Platform } from 'react-native';

const RINGING_CHANNEL = 'incoming-calls';
const MISSED_CHANNEL = 'missed-calls';
const ONGOING_CHANNEL = 'ongoing-call';
const ONGOING_ID = 'ongoing-call';
const ICON = 'notification_icon';
const ROSE = '#E11D48';

const incomingId = (callId: string) => `call-${callId}`;

export interface IncomingCallInfo {
  callId: string;
  callerId: string;
  callerName: string;
}

/** Rings, and fills the screen when the phone is locked. */
export async function showIncomingCall(call: IncomingCallInfo): Promise<void> {
  if (Platform.OS !== 'android') return;
  const channelId = await notify.createChannel({
    id: RINGING_CHANNEL,
    name: 'Incoming calls',
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    sound: 'ringtone',
    vibration: true,
    vibrationPattern: [800, 700, 800, 700],
  });
  await notify.displayNotification({
    id: incomingId(call.callId),
    title: call.callerName,
    body: 'MehfilAdda voice call',
    data: { callId: call.callId, url: `/chat/${call.callerId}` },
    android: {
      channelId,
      smallIcon: ICON,
      color: ROSE,
      category: AndroidCategory.CALL,
      importance: AndroidImportance.HIGH,
      visibility: AndroidVisibility.PUBLIC,
      ongoing: true,
      autoCancel: false,
      loopSound: true,
      timeoutAfter: 45_000,
      pressAction: { id: 'open-call', launchActivity: 'default' },
      // `mainComponent` marks this launch for modules/call-screen, which then
      // lets the call, and only the call, show over the lock screen.
      fullScreenAction: {
        id: 'open-call',
        launchActivity: 'default',
        mainComponent: 'incoming-call',
      },
      actions: [
        { title: 'Decline', pressAction: { id: 'decline' } },
        { title: 'Answer', pressAction: { id: 'answer', launchActivity: 'default' } },
      ],
    },
  });
}

export async function clearIncomingCall(callId: string): Promise<void> {
  if (Platform.OS !== 'android') return;
  await notify.cancelNotification(incomingId(callId));
}

export async function showMissedCall(call: IncomingCallInfo): Promise<void> {
  if (Platform.OS !== 'android') return;
  const channelId = await notify.createChannel({
    id: MISSED_CHANNEL,
    name: 'Missed calls',
    importance: AndroidImportance.DEFAULT,
  });
  await notify.displayNotification({
    id: `missed-${call.callId}`,
    title: 'Missed call',
    body: `${call.callerName} called you. Tap to call back.`,
    data: { url: `/chat/${call.callerId}` },
    android: {
      channelId,
      smallIcon: ICON,
      color: ROSE,
      pressAction: { id: 'open', launchActivity: 'default' },
    },
  });
}

/** Keeps the microphone working when the person leaves the app during a call. */
export async function showOngoingCall(name: string): Promise<void> {
  if (Platform.OS !== 'android') return;
  const channelId = await notify.createChannel({
    id: ONGOING_CHANNEL,
    name: 'Ongoing call',
    importance: AndroidImportance.LOW,
  });
  await notify.displayNotification({
    id: ONGOING_ID,
    title: name,
    body: 'Voice call in progress',
    android: {
      channelId,
      smallIcon: ICON,
      color: ROSE,
      category: AndroidCategory.CALL,
      ongoing: true,
      showChronometer: true,
      timestamp: Date.now(),
      asForegroundService: true,
      foregroundServiceTypes: [AndroidForegroundServiceType.FOREGROUND_SERVICE_TYPE_MICROPHONE],
      pressAction: { id: 'open-call', launchActivity: 'default' },
    },
  });
}

export async function clearOngoingCall(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await notify.stopForegroundService();
  await notify.cancelNotification(ONGOING_ID);
}

/** Browser tabs only; phones get these from the server. */
export async function showInBackground(
  _title: string,
  _body: string,
  _url: string,
  _tag: string,
  _stay = false
): Promise<void> {}
