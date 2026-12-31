import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import notify, { EventType, type Event } from 'react-native-notify-kit';
import { AppState, Platform } from 'react-native';
import { getSupabaseClient } from '../supabase';
import { clearIncomingCall, showIncomingCall, showMissedCall } from './callAlerts';
import { notifyOther } from './notify';
import { setPendingAction } from './pending';

export const CALL_PUSH_TASK = 'mehfiladda-call-push';

/** A call started or stopped ringing. Runs even when the app is closed. */
async function onPush(payload: Record<string, unknown>): Promise<void> {
  const raw = (payload.data ?? {}) as Record<string, unknown>;
  let data = raw;
  if (typeof raw.dataString === 'string') {
    try {
      data = { ...raw, ...(JSON.parse(raw.dataString) as Record<string, unknown>) };
    } catch {
      // Use the fields as they came.
    }
  }
  if (typeof data.call_id !== 'string') return;
  const call = {
    callId: data.call_id,
    callerId: String(data.caller_id ?? ''),
    callerName: String(data.caller_name ?? 'MehfilAdda'),
  };
  // With the app on screen, its own call screen and banners take over.
  const onScreen = AppState.currentState === 'active';

  if (data.type === 'call' && !onScreen) {
    // The caller's screen changes from "Calling" to "Ringing".
    if (await showIncomingCall(call)) {
      await getSupabaseClient()?.rpc('call_ringing', { p_call: call.callId });
    }
    // The push may have been delayed; don't ring for a call that already ended.
    const { data: row } =
      (await getSupabaseClient()
        ?.from('calls')
        .select('status')
        .eq('id', call.callId)
        .maybeSingle()) ?? {};
    if (row && row.status !== 'ringing') await clearIncomingCall(call.callId);
  }
  if (data.type === 'call_close') {
    await clearIncomingCall(call.callId);
    if (data.missed && !onScreen) await showMissedCall(call);
  }
}

export async function onNotificationEvent({ type, detail }: Event): Promise<void> {
  // Swiping the call away silences it.
  const dismissed = type === EventType.DISMISSED && detail.notification?.data?.callId;
  if (typeof dismissed === 'string') return clearIncomingCall(dismissed);
  if (type !== EventType.ACTION_PRESS && type !== EventType.PRESS) return;
  const data = detail.notification?.data ?? {};
  const callId = typeof data.callId === 'string' ? data.callId : null;
  const action = detail.pressAction?.id;

  if (callId && action === 'decline') {
    await clearIncomingCall(callId);
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.rpc('end_call', { p_call: callId });
      notifyOther(supabase, 'call_close', callId);
    }
  } else if (callId && action === 'answer') {
    await clearIncomingCall(callId);
    await setPendingAction({ kind: 'answer', callId });
  } else if (!callId && typeof data.url === 'string') {
    await setPendingAction({ kind: 'open', url: data.url });
  }
}

if (Platform.OS === 'android') {
  TaskManager.defineTask<Notifications.NotificationTaskPayload>(
    CALL_PUSH_TASK,
    async ({ data }) => {
      if (data && !('actionIdentifier' in data)) {
        await onPush(data as unknown as Record<string, unknown>);
      }
    }
  );
  notify.onBackgroundEvent(onNotificationEvent);
  // The service runs until the call ends and stops it.
  notify.registerForegroundService(() => new Promise(() => {}));
}
