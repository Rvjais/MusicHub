export interface IncomingCallInfo {
  callId: string;
  callerId: string;
  callerName: string;
}

const canShow = () =>
  typeof Notification !== 'undefined' &&
  Notification.permission === 'granted' &&
  'serviceWorker' in navigator;

/** For a tab in the background. Shares its tag with the server's notification,
 *  so whichever arrives second replaces the first. */
export async function showInBackground(
  title: string,
  body: string,
  url: string,
  tag: string,
  stay = false
): Promise<void> {
  if (!canShow() || document.visibilityState === 'visible') return;
  const worker = await navigator.serviceWorker.getRegistration(
    `${process.env.EXPO_BASE_URL ?? ''}/`
  );
  await worker?.showNotification(title, {
    body,
    tag,
    icon: `${process.env.EXPO_BASE_URL ?? ''}/icon-192.png`,
    requireInteraction: stay,
    data: { url },
  });
}

export async function showIncomingCall(call: IncomingCallInfo): Promise<void> {
  await showInBackground(
    `${call.callerName} is calling`,
    'MehfilAdda voice call',
    `/chat/${call.callerId}`,
    `call-${call.callId}`,
    true
  );
}

export async function clearIncomingCall(callId: string): Promise<void> {
  if (!canShow()) return;
  const worker = await navigator.serviceWorker.getRegistration(
    `${process.env.EXPO_BASE_URL ?? ''}/`
  );
  const shown = (await worker?.getNotifications({ tag: `call-${callId}` })) ?? [];
  // A missed-call notice reuses the tag and should stay.
  shown.filter((n) => n.requireInteraction).forEach((n) => n.close());
}

export const hideIncomingCall = clearIncomingCall;

export async function showMissedCall(call: IncomingCallInfo): Promise<void> {
  await showInBackground(
    'Missed call',
    `${call.callerName} called you. Tap to call back.`,
    `/chat/${call.callerId}`,
    `call-${call.callId}`
  );
}

export async function showOngoingCall(_name: string): Promise<void> {}
export async function clearOngoingCall(): Promise<void> {}
