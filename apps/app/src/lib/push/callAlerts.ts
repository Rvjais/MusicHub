import notify, {
  AndroidCategory,
  AndroidForegroundServiceType,
  AndroidImportance,
  AndroidVisibility,
} from 'react-native-notify-kit';
import { Platform } from 'react-native';
import { CallScreen } from '../../../modules/call-screen';
import { CHANNEL } from './channelIds';
import { createCallChannel, createMissedCallChannel } from './channels';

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

/** Rings, and fills the screen when the phone is locked. False if the person turned it off. */
export async function showIncomingCall(call: IncomingCallInfo): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  await createCallChannel();
  if (await notify.isChannelBlocked(CHANNEL.calls)) return false;
  await notify.displayNotification({
    id: incomingId(call.callId),
    title: call.callerName,
    body: 'MehfilAdda voice call',
    data: { callId: call.callId, url: `/chat/${call.callerId}` },
    android: {
      channelId: CHANNEL.calls,
      smallIcon: ICON,
      color: ROSE,
      category: AndroidCategory.CALL,
      importance: AndroidImportance.HIGH,
      visibility: AndroidVisibility.PUBLIC,
      ongoing: true,
      autoCancel: false,
      // Shown again when both the push and the live connection report the call.
      onlyAlertOnce: true,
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
  CallScreen?.startRinging(call.callId, incomingId(call.callId));
  return true;
}

/** The app is on screen now and rings by itself. */
export async function hideIncomingCall(callId: string): Promise<void> {
  if (Platform.OS !== 'android') return;
  await notify.cancelNotification(incomingId(callId));
}

/** Stops ringing and takes the notification away. */
export async function clearIncomingCall(callId: string): Promise<void> {
  if (Platform.OS !== 'android') return;
  CallScreen?.stopRinging(callId);
  await notify.cancelNotification(incomingId(callId));
}

export async function showMissedCall(call: IncomingCallInfo): Promise<void> {
  if (Platform.OS !== 'android') return;
  await createMissedCallChannel();
  await notify.displayNotification({
    id: `missed-${call.callId}`,
    title: 'Missed call',
    body: `${call.callerName} called you. Tap to call back.`,
    data: { url: `/chat/${call.callerId}` },
    android: {
      channelId: CHANNEL.missed,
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
