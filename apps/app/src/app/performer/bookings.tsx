import { useRouter } from 'expo-router';
import { CalendarDays } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { Booking, BookingStatus } from '@showwale/shared';
import { AppHeader } from '@/components/AppHeader';
import { BookingCard } from '@/components/BookingCard';
import { ServiceFeedbackModal } from '@/components/ServiceFeedbackModal';
import { useShowWale } from '@/context/ShowWaleContext';

const TABS: { key: 'all' | BookingStatus; label: string }[] = [
  { key: 'all', label: 'All Gigs' },
  { key: 'pending', label: 'Requests' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'completed', label: 'Completed' },
];

export default function ArtistBookingsScreen() {
  const router = useRouter();
  const {
    bookings,
    profile,
    myPortfolio,
    updateBookingStatus,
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
  };

  const handleSaveServiceFeedback = async (rating: number, comment: string) => {
    if (!feedbackTarget) return;
    setSavingFeedback(true);
    setFeedbackError(null);
    const res = await submitArtistServiceFeedback({
      bookingId: feedbackTarget.id,
      rating,
      feedback:
        comment.trim() ||
        'Completed live performance cleanly with smooth soundcheck and crowd response.',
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
    <View className="flex-1 bg-[#F5F7FA]">
      <AppHeader
        title="Bookings & Calendar"
        subtitle="Completed gigs automatically join your portfolio with service ratings"
      />

      <ScrollView className="flex-1 px-4 pt-4">
        <View className="max-w-5xl w-full self-center pb-14">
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
                        ? 'bg-[#1B5EFF] border-[#1B5EFF]'
                        : 'bg-white border-[#E2E8F0]'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        active ? 'text-white' : 'text-[#475569]'
                      }`}
                    >
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          {artistBookings.length === 0 ? (
            <View className="rounded-3xl border border-dashed border-[#CBD5E1] bg-white p-8 items-center">
              <CalendarDays size={28} color="#94A3B8" />
              <Text className="font-display text-base font-extrabold text-[#0F172A] mt-3">
                No gigs in this view
              </Text>
              <Text className="text-xs text-[#64748B] text-center mt-1">
                New client requests and SOS claims appear here automatically.
              </Text>
            </View>
          ) : (
            artistBookings.map((booking) => {
              const entry = completedEventsByBooking.get(booking.id);
              const hasArtistFeedback = Boolean(entry?.artist_rating);
              return (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  viewerRole="artist"
                  hasArtistFeedback={hasArtistFeedback}
                  onChat={() => router.push(`/chat/${booking.manager_id}`)}
                  onUpdateStatus={(status) =>
                    void handleStatusChange(booking, status)
                  }
                  onRateService={() => {
                    setFeedbackError(null);
                    setJustCompleted(false);
                    setFeedbackTarget(booking);
                  }}
                />
              );
            })
          )}
        </View>
      </ScrollView>

      <ServiceFeedbackModal
        visible={Boolean(feedbackTarget)}
        title="Rate Service & Event Feedback"
        subtitle={
          feedbackTarget
            ? `${feedbackTarget.event_type} · ${feedbackTarget.venue_address}, ${feedbackTarget.city}`
            : ''
        }
        helperNote={
          justCompleted
            ? 'Event added to your portfolio! Rate the service & leave feedback so Event Managers can evaluate your work.'
            : 'Shown in your portfolio & public profile for Event Managers.'
        }
        initialRating={activeEntry?.artist_rating ?? 5}
        initialComment={activeEntry?.artist_feedback ?? ''}
        placeholder="Describe crowd energy, sound coordination, set timing, and overall service delivery..."
        submitLabel="Save to Portfolio"
        cancelLabel={justCompleted ? 'Rate Later' : 'Cancel'}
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
