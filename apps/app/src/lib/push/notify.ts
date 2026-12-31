import type { SupabaseClient } from '@supabase/supabase-js';

export type NotifyEvent = 'message' | 'booking' | 'call' | 'call_close' | 'verification' | 'comment';

export type TestResult = 'sent' | 'offline' | 'not_registered' | 'gone' | 'no_key' | 'bad_key' | 'other_project' | 'refused';

/** Asks the server to notify this device in a few seconds, or to say why it can't. */
export async function sendTestNotification(
  supabase: SupabaseClient,
  token: string | null
): Promise<{ result: TestResult; detail?: string }> {
  if (!token) return { result: 'not_registered' };
  const { data, error } = await supabase.functions
    .invoke('notify', { body: { event: 'test', token } })
    .catch((err: unknown) => ({ data: null, error: err }));
  if (error || !data) return { result: 'offline' };
  const answer = data as { problem?: TestResult; detail?: string };
  return { result: answer.problem ?? 'sent', detail: answer.detail };
}

/** Tells the other person's devices. Never blocks or fails what the user did. */
export function notifyOther(
  supabase: SupabaseClient,
  event: NotifyEvent,
  id: string,
  extra: Record<string, string> = {}
): void {
  void supabase.functions.invoke('notify', { body: { event, id, ...extra } }).catch(() => {});
}

// Booking updates arrive without saying who made them. Remember our own so the
// app doesn't notify people about what they just did themselves.
const ownBookingChanges = new Map<string, number>();

export function markOwnBookingChange(bookingId: string): void {
  ownBookingChanges.set(bookingId, Date.now());
}

export function isOwnBookingChange(bookingId: string): boolean {
  return Date.now() - (ownBookingChanges.get(bookingId) ?? 0) < 15_000;
}
