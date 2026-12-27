import { useRouter } from 'expo-router';
import { CalendarX2, Radio } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { Booking, BookingStatus } from '@showwale/shared';
import { GlassPressable } from '@/components/glass';
import { AppHeader } from '@/components/AppHeader';
import { BookingCard } from '@/components/BookingCard';
import { PulsingDot } from '@/components/MusicMotion';
import { ServiceFeedbackModal } from '@/components/ServiceFeedbackModal';
import { useShowWale } from '@/context/ShowWaleContext';
import { CONTENT_MAX_WIDTH, useResponsive, useTabBarSpace } from '@/theme/glass';
import { tr } from '@/lib/i18n';

const STATUS_FILTERS: ('all' | BookingStatus)[] = [
  'all',
  'pending',
  'confirmed',
  'completed',
  'cancelled',
];

export default function ManagerBookingsScreen() {
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const { columns } = useResponsive();
  const {
    bookings,
    profile,
    reviewsByArtist,
    updateBookingStatus,
    markBookingAdvancePaid,
    answerPriceOffer,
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
      comment: comment.trim(),
    });
    setSavingReview(false);
    if (res.error) {
      setReviewError(res.error);
      return;
    }
    setReviewTarget(null);
  };

  return (
    <View className="flex-1">
      <AppHeader
        title={tr('Event Bookings')}
        subtitle={tr('Manage event dates & standby SOS dispatch')}
      />

      <ScrollView className="flex-1 px-4 pt-4">
        <View
          className="w-full self-center"
          style={{ paddingBottom: tabBarSpace + 24, maxWidth: CONTENT_MAX_WIDTH }}
        >
          <View className="rounded-3xl bg-[#FFF3EC] dark:bg-[#F04E14]/15 border border-[#FFD3BF] dark:border-[#F04E14]/40 p-4 mb-4 flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <View className="flex-row items-center gap-2">
                <PulsingDot size={8} color="#F04E14" />
                <Text className="text-xs font-bold text-[#C2390A] dark:text-[#FFAE8C]">
                  {tr('Artist Dropped Out?')}
                </Text>
              </View>
              <Text className="text-xs text-[#7A2607] dark:text-[#FFD3BF] mt-1">
                {tr(
                  'Broadcast an Urgent SOS alert to standby Punjab artists for instant replacement.'
                )}
              </Text>
            </View>
            <GlassPressable
              onPress={() => router.push('/manager/sos')}
              className="rounded-full bg-[#F04E14] px-4 py-2.5 flex-row items-center gap-1.5 active:opacity-85"
            >
              <Radio size={12} color="#FFFFFF" />
              <Text className="text-xs font-bold text-white">{tr('SOS')}</Text>
            </GlassPressable>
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
                        ? 'bg-[#E11D48] border-[#E11D48]'
                        : 'bg-white/70 dark:bg-white/[0.08] border-white/60 dark:border-white/10'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold capitalize ${
                        active ? 'text-white' : 'text-[#594E54] dark:text-[#DACFD4]'
                      }`}
                    >
                      {tr(status)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          {myBookings.length === 0 ? (
            <View className="rounded-3xl border border-dashed border-[#DACFD4] dark:border-white/15 bg-white/70 dark:bg-white/[0.08] p-8 items-center">
              <CalendarX2 size={28} color="#A89BA1" />
              <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3] mt-3">
                {filter === 'all' ? tr('No bookings') : tr('No {0} bookings', tr(filter))}
              </Text>
              <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] text-center mt-1">
                {tr('Explore Punjab artists & Reels to lock your event lineup.')}
              </Text>
              <GlassPressable
                onPress={() => router.push('/manager')}
                className="mt-4 rounded-full bg-[#E11D48] px-5 py-2.5"
              >
                <Text className="text-xs font-bold text-white">{tr('Explore Artists')}</Text>
              </GlassPressable>
            </View>
          ) : (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: columns === 1 ? 'flex-start' : 'space-between',
              }}
            >
              {myBookings.map((booking) => {
                const reviewed = (
                  reviewsByArtist[booking.artist_id] ?? []
                ).some((r) => r.booking_id === booking.id);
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
                      viewerRole="manager"
                      hasReview={reviewed}
                      onChat={() => router.push(`/chat/${booking.artist_id}`)}
                      onUpdateStatus={(status) =>
                        updateBookingStatus(booking.id, status)
                      }
                      onAnswerOffer={(accept) => answerPriceOffer(booking, accept)}
                      onMarkAdvancePaid={() =>
                        void markBookingAdvancePaid(booking.id)
                      }
                      onTriggerSos={() => handleOpenSosFromBooking(booking)}
                      onLeaveReview={() => {
                        setReviewError(null);
                        setReviewTarget(booking);
                      }}
                    />
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      <ServiceFeedbackModal
        visible={Boolean(reviewTarget)}
        title={tr('Review {0}', reviewTarget?.artist_portfolio?.stage_name ||
          reviewTarget?.artist?.full_name ||
          tr('Artist'))}
        subtitle={
          reviewTarget ? `${tr(reviewTarget.event_type)} · ${tr(reviewTarget.city)}` : ''
        }
        helperNote={tr('Your verified review updates this event in the artist portfolio for future organizers.')}
        placeholder={tr('How was the crowd response, punctuality, and stage energy?')}
        submitLabel={tr('Submit Review')}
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
