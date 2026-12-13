import { useRouter } from 'expo-router';
import { CalendarX2, Radio } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { Booking, BookingStatus } from '@showwale/shared';
import { AppHeader } from '@/components/AppHeader';
import { BookingCard } from '@/components/BookingCard';
import { PulsingDot } from '@/components/MusicMotion';
import { ServiceFeedbackModal } from '@/components/ServiceFeedbackModal';
import { useShowWale } from '@/context/ShowWaleContext';

const STATUS_FILTERS: ('all' | BookingStatus)[] = [
  'all',
  'pending',
  'confirmed',
  'completed',
  'cancelled',
];

export default function ManagerBookingsScreen() {
  const router = useRouter();
  const {
    bookings,
    profile,
    reviewsByArtist,
    updateBookingStatus,
    markBookingAdvancePaid,
    submitReview,
  } = useShowWale();

  const [filter, setFilter] = useState<'all' | BookingStatus>('all');
  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null);
  const [savingReview, setSavingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const myBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (profile && b.manager_id !== profile.id) return false;
      if (filter !== 'all' && b.status !== filter) return false;
      return true;
    });
  }, [bookings, profile, filter]);

  const handleOpenSosFromBooking = (booking: Booking) => {
    const category = booking.artist_portfolio?.category || 'Singer';
    router.push({
      pathname: '/manager/sos',
      params: {
        category,
        city: booking.city,
        venue: booking.venue_address,
        eventType: booking.event_type,
        price: String(booking.agreed_price),
      },
    });
  };

  const handleSaveReview = async (rating: number, comment: string) => {
    if (!reviewTarget) return;
    setSavingReview(true);
    setReviewError(null);
    const res = await submitReview({
      bookingId: reviewTarget.id,
      artistId: reviewTarget.artist_id,
      rating,
      comment: comment.trim() || 'Outstanding live performance in Punjab!',
    });
    setSavingReview(false);
    if (res.error) {
      setReviewError(res.error);
      return;
    }
    setReviewTarget(null);
  };

  return (
    <View className="flex-1 bg-[#F5F7FA]">
      <AppHeader
        title="Event Bookings"
        subtitle="Manage event dates & standby SOS dispatch"
      />

      <ScrollView className="flex-1 px-4 pt-4">
        <View className="max-w-5xl w-full self-center pb-14">
          <View className="rounded-3xl bg-[#FEF2F2] border border-[#FECACA] p-4 mb-4 flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <View className="flex-row items-center gap-2">
                <PulsingDot size={8} color="#EF4444" />
                <Text className="text-xs font-bold text-[#DC2626]">
                  Artist Dropped Out?
                </Text>
              </View>
              <Text className="text-xs text-[#7F1D1D] mt-1">
                Broadcast an Urgent SOS alert to standby Punjab artists for
                instant replacement.
              </Text>
            </View>
            <Pressable
              onPress={() => router.push('/manager/sos')}
              className="rounded-full bg-[#EF4444] px-4 py-2.5 flex-row items-center gap-1.5 active:opacity-85"
            >
              <Radio size={12} color="#FFFFFF" />
              <Text className="text-xs font-bold text-white">SOS</Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-4"
          >
            <View className="flex-row gap-2">
              {STATUS_FILTERS.map((status) => {
                const active = filter === status;
                return (
                  <Pressable
                    key={status}
                    onPress={() => setFilter(status)}
                    className={`rounded-full px-4 py-1.5 border ${
                      active
                        ? 'bg-[#1B5EFF] border-[#1B5EFF]'
                        : 'bg-white border-[#E2E8F0]'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold capitalize ${
                        active ? 'text-white' : 'text-[#475569]'
                      }`}
                    >
                      {status}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          {myBookings.length === 0 ? (
            <View className="rounded-3xl border border-dashed border-[#CBD5E1] bg-white p-8 items-center">
              <CalendarX2 size={28} color="#94A3B8" />
              <Text className="font-display text-base font-extrabold text-[#0F172A] mt-3">
                No {filter === 'all' ? '' : filter} bookings
              </Text>
              <Text className="text-xs text-[#64748B] text-center mt-1">
                Explore Punjab artists & Reels to lock your event lineup.
              </Text>
              <Pressable
                onPress={() => router.push('/manager')}
                className="mt-4 rounded-full bg-[#1B5EFF] px-5 py-2.5"
              >
                <Text className="text-xs font-bold text-white">
                  Explore Artists
                </Text>
              </Pressable>
            </View>
          ) : (
            myBookings.map((booking) => {
              const reviewed = (reviewsByArtist[booking.artist_id] ?? []).some(
                (r) => r.booking_id === booking.id
              );
              return (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  viewerRole="manager"
                  hasReview={reviewed}
                  onChat={() => router.push(`/chat/${booking.artist_id}`)}
                  onUpdateStatus={(status) =>
                    void updateBookingStatus(booking.id, status)
                  }
                  onMarkAdvancePaid={() =>
                    void markBookingAdvancePaid(booking.id)
                  }
                  onTriggerSos={() => handleOpenSosFromBooking(booking)}
                  onLeaveReview={() => {
                    setReviewError(null);
                    setReviewTarget(booking);
                  }}
                />
              );
            })
          )}
        </View>
      </ScrollView>

      <ServiceFeedbackModal
        visible={Boolean(reviewTarget)}
        title={`Review ${
          reviewTarget?.artist_portfolio?.stage_name ||
          reviewTarget?.artist?.full_name ||
          'Artist'
        }`}
        subtitle={
          reviewTarget ? `${reviewTarget.event_type} · ${reviewTarget.city}` : ''
        }
        helperNote="Your verified review updates this event in the artist portfolio for future organizers."
        placeholder="How was the crowd response, punctuality, and stage energy?"
        submitLabel="Submit Review"
        saving={savingReview}
        errorMessage={reviewError}
        onClose={() => {
          setReviewTarget(null);
          setReviewError(null);
        }}
        onSubmit={handleSaveReview}
      />
    </View>
  );
}
