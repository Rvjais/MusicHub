import type { Call } from '@showwale/shared';
import { tr } from '@/lib/i18n';

/** 0:07, 12:45, 1:02:03 */
export function formatDuration(ms: number): string {
  const total = Math.floor(ms / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`;
}

/** How a finished call reads in the chat, or null while it is still going. */
export function describeCall(
  call: Call,
  userId: string
): { text: string; missed: boolean } | null {
  if (call.status === 'ringing' || call.status === 'accepted') return null;
  const mine = call.caller_id === userId;
  if (call.status === 'ended' && call.answered_at && call.ended_at) {
    const length = new Date(call.ended_at).getTime() - new Date(call.answered_at).getTime();
    return { text: tr('Voice call · {0}', formatDuration(Math.max(0, length))), missed: false };
  }
  if (call.status === 'declined') {
    return { text: mine ? tr('Call declined') : tr('You declined a call'), missed: false };
  }
  if (!mine) return { text: tr('Missed call'), missed: true };
  return { text: call.status === 'cancelled' ? tr('Cancelled call') : tr('No answer'), missed: false };
}
