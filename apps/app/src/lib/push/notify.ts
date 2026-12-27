import type { SupabaseClient } from '@supabase/supabase-js';

export type NotifyEvent = 'message' | 'booking' | 'call' | 'call_close' | 'verification';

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
