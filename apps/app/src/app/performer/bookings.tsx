import { useRouter } from 'expo-router';
import { CalendarDays } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { Booking, BookingStatus } from '@showwale/shared';
import { AppHeader } from '@/components/AppHeader';
import { BookingCard } from '@/components/BookingCard';
import { ServiceFeedbackModal } from '@/components/ServiceFeedbackModal';
import { FormScrollView } from '@/components/keyboard';
import { ArtistCalendarCard } from '@/components/ArtistCalendarCard';
import { useShowWale } from '@/context/ShowWaleContext';
import { CONTENT_MAX_WIDTH, useResponsive, useTabBarSpace } from '@/theme/glass';
import { tr } from '@/lib/i18n';

const TABS: { key: 'all' | BookingStatus; label: string }[] = [
  { key: 'all', label: 'All Shows' },
  { key: 'pending', label: 'Requests' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'completed', label: 'Completed' },
];

export default function ArtistBookingsScreen() {
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const { columns } = useResponsive();
  const {
    bookings,
    profile,
    myPortfolio,
    updateBookingStatus,
    makePriceOffer,
    submitArtistServiceFeedback,
  } = useShowWale();
  const [tab, setTab] = useState<'all' | BookingStatus>('all');
  const [feedbackTarget, setFeedbackTarget] = useState<Booking | null>(null);
  const [justCompleted, setJustCompleted] = useState(false);
  const [savingFeedback, setSavingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const artistBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (profile && b.artist_id !== profile.id) return false;
      if (tab !== 'all' && b.status !== tab) return false;
      return true;
    });
  }, [bookings, profile, tab]);

  const completedEventsByBooking = useMemo(() => {
    const map = new Map<
      string,
      NonNullable<typeof myPortfolio>['completed_events'] extends (infer U)[] | undefined
        ? U
        : never
    >();
    for (const ev of myPortfolio?.completed_events ?? []) {
      map.set(ev.booking_id, ev);
    }
    return map;
  }, [myPortfolio?.completed_events]);

  const activeEntry = feedbackTarget
    ? completedEventsByBooking.get(feedbackTarget.id)
    : undefined;

  const handleStatusChange = async (
    booking: Booking,
    nextStatus: BookingStatus
  ) => {
    const res = await updateBookingStatus(booking.id, nextStatus);
    if (!res.error && nextStatus === 'completed') {
      setFeedbackError(null);
      setJustCompleted(true);
      setFeedbackTarget(booking);
    }
    return res;
  };

  const handleSaveServiceFeedback = async (rating: number, comment: string) => {
    if (!feedbackTarget) return;
    setSavingFeedback(true);
    setFeedbackError(null);
    const res = await submitArtistServiceFeedback({
      bookingId: feedbackTarget.id,
      rating,
      feedback: comment.trim(),
    });
    setSavingFeedback(false);
    if (res.error) {
      setFeedbackError(res.error);
      return;
    }
    setFeedbackTarget(null);
    setJustCompleted(false);
  };

  return (
    <View className="flex-1">
      <AppHeader
        title={tr('Bookings & Calendar')}
        subtitle={tr('Completed shows automatically join your portfolio with service ratings')}
      />

      <FormScrollView className="flex-1 px-4 pt-4">
        <View
          className="w-full self-center"
          style={{ paddingBottom: tabBarSpace + 24, maxWidth: CONTENT_MAX_WIDTH }}
        >
          <ArtistCalendarCard />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-4"
          >
            <View className="flex-row gap-2">
              {TABS.map((t) => {
                const active = tab === t.key;
                return (
                  <Pressable
                    key={t.key}
                    onPress={() => setTab(t.key)}
                    className={`rounded-full px-4 py-1.5 border ${
                      active
                        ? 'bg-[#E11D48] border-[#E11D48]'
                        : 'bg-white/70 dark:bg-white/[0.08] border-white/60 dark:border-white/10'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        active ? 'text-white' : 'text-[#594E54] dark:text-[#DACFD4]'
                      }`}
                    >
                      {tr(t.label)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          {artistBookings.length === 0 ? (
            <View className="rounded-3xl border border-dashed border-[#DACFD4] dark:border-white/15 bg-white/70 dark:bg-white/[0.08] p-8 items-center">
              <CalendarDays size={28} color="#A89BA1" />
              <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3] mt-3">
                {tr('No shows in this view')}
              </Text>
              <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] text-center mt-1">
                {tr('New client requests and SOS claims appear here automatically.')}
              </Text>
            </View>
          ) : (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: columns === 1 ? 'flex-start' : 'space-between',
              }}
            >
              {artistBookings.map((booking) => {
                const entry = completedEventsByBooking.get(booking.id);
                const hasArtistFeedback = Boolean(entry?.artist_rating);
                return (
                  <View
                    key={booking.id}
                    style={{
                      width:
                        columns === 1
                          ? '100%'
                          : columns === 2
                            ? '48.8%'
                            : '31.9%',
                    }}
                  >
                    <BookingCard
                      booking={booking}
                      viewerRole="artist"
                      hasArtistFeedback={hasArtistFeedback}
                      onChat={() => router.push(`/chat/${booking.manager_id}`)}
                      onUpdateStatus={(status) =>
                        handleStatusChange(booking, status)
                      }
                      onMakeOffer={(price) => makePriceOffer(booking.id, price)}
                      onRateService={() => {
                        setFeedbackError(null);
                        setJustCompleted(false);
                        setFeedbackTarget(booking);
                      }}
                    />
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </FormScrollView>

      <ServiceFeedbackModal
        visible={Boolean(feedbackTarget)}
        title={tr('Rate Service & Event Feedback')}
        subtitle={
          feedbackTarget
            ? `${tr(feedbackTarget.event_type)} · ${feedbackTarget.venue_address}, ${tr(feedbackTarget.city)}`
            : ''
        }
        helperNote={
          justCompleted
            ? tr('Event added to your portfolio! Rate the service & leave feedback so Event Managers can evaluate your work.')
            : tr('Shown in your portfolio & public profile for Event Managers.')
        }
        initialRating={activeEntry?.artist_rating ?? 5}
        initialComment={activeEntry?.artist_feedback ?? ''}
        placeholder={tr('Describe crowd energy, sound coordination, set timing, and overall service delivery...')}
        submitLabel={tr('Save to Portfolio')}
        cancelLabel={justCompleted ? tr('Rate Later') : tr('Cancel')}
        saving={savingFeedback}
        errorMessage={feedbackError}
        onClose={() => {
          setFeedbackTarget(null);
          setJustCompleted(false);
          setFeedbackError(null);
        }}
        onSubmit={handleSaveServiceFeedback}
      />
    </View>
  );
}
