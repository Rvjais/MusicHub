import { usePathname, useRouter } from 'expo-router';
import { CalendarCheck2, MessageSquareText, PhoneMissed, X, type LucideIcon } from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatINR, type Booking } from '@showwale/shared';
import { useCalls } from '@/context/CallContext';
import { useShowWale } from '@/context/ShowWaleContext';
import { showInBackground } from '@/lib/push/callAlerts';
import { isOwnBookingChange } from '@/lib/push/notify';
import { playSound } from '@/lib/sounds';
import { shadow } from '@/theme/glass';
import { tr } from '@/lib/i18n';

interface Banner {
  key: string;
  icon: LucideIcon;
  title: string;
  body: string;
  url: string;
}

const isFresh = (at: string | null | undefined) =>
  Boolean(at) && Math.abs(Date.now() - new Date(at as string).getTime()) < 60_000;

function describeBooking(
  booking: Booking,
  isArtist: boolean,
  before: string | undefined
): [string, string] | null {
  const what = tr('{0} in {1}', tr(booking.event_type), tr(booking.city));
  const other = isArtist
    ? booking.manager?.full_name
    : booking.artist_portfolio?.stage_name || booking.artist?.full_name;
  const who = other ?? 'MehfilAdda';
  if (booking.status === 'pending') {
    if (booking.artist_offer) {
      if (isArtist) return null;
      return [tr('New price offer'), tr('{0} asks {1}: {2}', who, formatINR(booking.artist_offer), what)];
    }
    if (!isArtist) return null;
    if (before) return [tr('Price not accepted'), tr('{0} kept the first price: {1}', who, what)];
    return [tr('New booking request'), tr('{0} wants to book you: {1}', who, what)];
  }
  if (booking.status === 'confirmed') {
    if (booking.advance_paid) return isArtist ? [tr('Advance marked as paid'), `${who}: ${what}`] : null;
    return [tr('Booking confirmed'), tr('{0} accepted: {1}', who, what)];
  }
  if (booking.status === 'cancelled') return [tr('Booking cancelled'), `${who}: ${what}`];
  return [tr('Event completed'), `${who}: ${what}`];
}

/** Pop-ups inside the app for new messages, booking changes and missed calls. */
export function NotificationBanners() {
  const router = useRouter();
  const pathname = usePathname();
  const { profile, messages, bookings, loading, pushState } = useShowWale();
  const { calls, callsLoaded, findPerson, view } = useCalls();
  const [banner, setBanner] = useState<Banner | null>(null);

  const userId = profile?.id;
  const isArtist = profile?.role === 'artist';
  const seen = useRef<{ userId?: string; keys: Set<string>; bookings: Map<string, string>; callsSeen: boolean }>({
    callsSeen: false,
    keys: new Set(),
    bookings: new Map(),
  });

  const show = useCallback(
    (next: Banner, tag: string) => {
      setTimeout(() => setBanner(next), 0);
      if (AppState.currentState === 'active') playSound('mehfil_notify');
      // A hidden browser tab: the server's notification covers it when set up.
      if (pushState !== 'on') void showInBackground(next.title, next.body, next.url, tag);
    },
    [pushState]
  );

  useEffect(() => {
    if (!userId || loading) return;
    const known = seen.current;
    const first = known.userId !== userId;
    if (first) seen.current = { userId, keys: new Set(), bookings: new Map(), callsSeen: false };
    const { keys, bookings: states } = seen.current;

    for (const message of messages) {
      if (keys.has(message.id)) continue;
      keys.add(message.id);
      if (first || message.receiver_id !== userId || message.is_read) continue;
      if (!isFresh(message.created_at)) continue;
      const url = `/chat/${message.sender_id}`;
      if (pathname === url) continue;
      void findPerson(message.sender_id).then(({ name }) =>
        show(
          { key: message.id, icon: MessageSquareText, title: name, body: message.content, url },
          `chat-${message.sender_id}`
        )
      );
    }

    for (const booking of bookings) {
      const state = `${booking.status}:${booking.advance_paid}:${booking.artist_offer ?? ''}`;
      const before = states.get(booking.id);
      states.set(booking.id, state);
      if (first || before === state || isOwnBookingChange(booking.id)) continue;
      if (before === undefined && !isFresh(booking.created_at)) continue;
      const text = describeBooking(booking, isArtist, before);
      if (!text) continue;
      show(
        {
          key: `${booking.id}:${state}`,
          icon: CalendarCheck2,
          title: text[0],
          body: text[1],
          url: isArtist ? '/performer/bookings' : '/manager/bookings',
        },
        `booking-${booking.id}`
      );
    }

    // Calls load separately; the first batch is history, not news.
    const firstCalls = !known.callsSeen || first;
    seen.current.callsSeen = callsLoaded;
    for (const call of callsLoaded ? calls : []) {
      if (call.status !== 'missed' && call.status !== 'cancelled') continue;
      if (keys.has(call.id)) continue;
      keys.add(call.id);
      if (firstCalls || call.callee_id !== userId || !isFresh(call.ended_at)) continue;
      const url = `/chat/${call.caller_id}`;
      // That chat already lists the call.
      if (pathname === url) continue;
      void findPerson(call.caller_id).then(({ name }) =>
        show(
          {
            key: call.id,
            icon: PhoneMissed,
            title: tr('Missed call'),
            body: tr('{0} called you. Tap to call back.', name),
            url,
          },
          `call-${call.id}`
        )
      );
    }
  }, [userId, isArtist, loading, messages, bookings, calls, callsLoaded, findPerson, pathname, show]);

  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(() => setBanner(null), 6000);
    return () => clearTimeout(timer);
  }, [banner]);

  if (!banner || !userId || view?.expanded || view?.phase === 'incoming') return null;
  const Icon = banner.icon;
  return (
    <SafeAreaView
      edges={['top']}
      pointerEvents="box-none"
      // Below the page header and the call bar, when there is one.
      style={{ position: 'absolute', top: view ? 124 : 0, left: 0, right: 0, zIndex: 50 }}
    >
      <Pressable
        key={banner.key}
        onPress={() => {
          setBanner(null);
          router.push(banner.url as Parameters<typeof router.push>[0]);
        }}
        accessibilityRole="alert"
        className="mt-2 mx-4 self-center flex-row items-center gap-3 rounded-3xl border border-[#ECE3E6] dark:border-white/10 bg-white dark:bg-[#2D2428] p-3.5 active:opacity-90"
        style={{ ...shadow.md, width: '92%', maxWidth: 440 }}
      >
        <View className="h-10 w-10 rounded-2xl bg-[#FFF0F3] dark:bg-[#E11D48]/20 items-center justify-center">
          <Icon size={18} color="#E11D48" />
        </View>
        <View className="flex-1">
          <Text
            className="text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3]"
            numberOfLines={1}
          >
            {tr(banner.title)}
          </Text>
          <Text className="mt-0.5 text-xs text-[#786C72] dark:text-[#A89BA1]" numberOfLines={2}>
            {tr(banner.body)}
          </Text>
        </View>
        <Pressable
          onPress={() => setBanner(null)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={tr('Dismiss')}
          className="h-8 w-8 rounded-full items-center justify-center"
        >
          <X size={15} color="#A89BA1" />
        </Pressable>
      </Pressable>
    </SafeAreaView>
  );
}
