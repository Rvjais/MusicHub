import {
  Calendar,
  MapPin,
  MessageSquare,
  Radio,
  Star,
} from 'lucide-react-native';
import { GlassPressable } from '@/components/glass';
import { InkIcon } from '@/components/InkIcon';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  formatEventDate,
  formatEventTime,
  formatINR,
  type Booking,
  type BookingStatus,
  type UserRole,
} from '@showwale/shared';
import { dropShadow } from '@/theme/glass';

interface BookingCardProps {
  booking: Booking;
  viewerRole: UserRole;
  hasReview?: boolean;
  hasArtistFeedback?: boolean;
  onChat: () => void;
  onUpdateStatus?: (status: BookingStatus) => void;
  onMarkAdvancePaid?: () => void;
  onTriggerSos?: () => void;
  onLeaveReview?: () => void;
  onRateService?: () => void;
}

const STATUS_STYLES: Record<
  BookingStatus,
  { bg: string; border: string; text: string; label: string }
> = {
  pending: {
    bg: 'bg-[#FFEFC2] dark:bg-[#FCB404]/20',
    border: 'border-[#FFE08A] dark:border-[#FCB404]/40',
    text: 'text-[#8A5200] dark:text-[#FFD45E]',
    label: 'Pending',
  },
  confirmed: {
    bg: 'bg-[#FFF0F3] dark:bg-[#E11D48]/20',
    border: 'border-[#FFC9D3] dark:border-[#E11D48]/40',
    text: 'text-[#E11D48] dark:text-[#FF8FA5]',
    label: 'Confirmed',
  },
  completed: {
    bg: 'bg-[#ECFDF5] dark:bg-[#10B981]/15',
    border: 'border-[#A7F3D0] dark:border-[#10B981]/40',
    text: 'text-[#047857] dark:text-[#6EE7B7]',
    label: 'Completed',
  },
  cancelled: {
    bg: 'bg-[#F7F1F3] dark:bg-white/10',
    border: 'border-[#ECE3E6] dark:border-white/10',
    text: 'text-[#786C72] dark:text-[#A89BA1]',
    label: 'Cancelled',
  },
};

export function BookingCard({
  booking,
  viewerRole,
  hasReview = false,
  hasArtistFeedback = false,
  onChat,
  onUpdateStatus,
  onMarkAdvancePaid,
  onTriggerSos,
  onLeaveReview,
  onRateService,
}: BookingCardProps) {
  const style = STATUS_STYLES[booking.status] ?? STATUS_STYLES.pending;
  const counterpartyName =
    viewerRole === 'manager'
      ? booking.artist_portfolio?.stage_name ||
        booking.artist?.full_name ||
        'Punjab Artist'
      : booking.manager?.full_name || 'Event Manager';
  const counterpartyMeta =
    viewerRole === 'manager'
      ? booking.artist_portfolio?.category || 'Live Performer'
      : `Client · ${booking.manager?.city || booking.city}`;

  return (
    <View
      className="bg-white/80 dark:bg-[#241B1F]/80 rounded-3xl border border-white/60 dark:border-white/10 p-4 mb-3.5"
      style={dropShadow({
        shadowColor: '#2D2428',
        shadowOpacity: 0.08,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
      })}
    >
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <View className="flex-row items-center gap-2 flex-wrap">
            <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
              {counterpartyName}
            </Text>
            {booking.is_sos_booking && (
              <View className="bg-[#F04E14] px-2 py-0.5 rounded-full flex-row items-center gap-1">
                <Radio size={10} color="#FFF" />
                <Text className="text-[10px] font-bold text-white">
                  SOS Claimed
                </Text>
              </View>
            )}
            {booking.advance_paid && (
              <View className="bg-[#ECFDF5] dark:bg-[#10B981]/15 border border-[#A7F3D0] dark:border-[#10B981]/40 px-2 py-0.5 rounded-full">
                <Text className="text-[10px] font-bold text-[#047857] dark:text-[#6EE7B7]">
                  Advance Paid
                </Text>
              </View>
            )}
          </View>
          <Text className="text-xs font-medium text-[#786C72] dark:text-[#A89BA1] mt-0.5">
            {counterpartyMeta} · {booking.event_type}
          </Text>
        </View>

        <View
          className={`px-2.5 py-1 rounded-full border ${style.bg} ${style.border}`}
        >
          <Text className={`text-[11px] font-bold ${style.text}`}>
            {style.label}
          </Text>
        </View>
      </View>

      <View className="mt-3 bg-white/60 dark:bg-white/[0.07] rounded-2xl p-3.5 border border-white/50 dark:border-white/10 gap-1.5">
        <View className="flex-row items-center gap-2">
          <Calendar size={14} color="#E11D48" />
          <Text className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]">
            {formatEventDate(booking.event_date)} ·{' '}
            {formatEventTime(booking.event_date)}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <MapPin size={14} color="#786C72" />
          <Text className="text-xs text-[#594E54] dark:text-[#DACFD4] flex-1" numberOfLines={2}>
            {booking.venue_address}, {booking.city}
          </Text>
        </View>
        {booking.notes ? (
          <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-1 italic">
            “{booking.notes}”
          </Text>
        ) : null}
      </View>

      {/* Fee + actions: the buttons wrap onto extra rows on narrow phones
          instead of running off the card. */}
      <View className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-2.5 mt-3 pt-3 border-t border-white/60 dark:border-white/10">
        <View className="shrink-0">
          <Text className="text-[11px] font-medium text-[#786C72] dark:text-[#A89BA1]">
            Agreed Fee
          </Text>
          <Text className="font-display text-lg font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
            {formatINR(booking.agreed_price)}
          </Text>
        </View>

        <View
          className="flex-row items-center gap-2 flex-wrap justify-end"
          style={{ flexShrink: 1, maxWidth: '100%' }}
        >
          <GlassPressable
            onPress={onChat}
            className="flex-row items-center gap-1.5 rounded-full bg-white dark:bg-[#2D2428] border border-[#ECE3E6] dark:border-white/10 px-3.5 py-2 active:opacity-80"
          >
            <InkIcon icon={MessageSquare} size={13} />
            <Text className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]">Chat</Text>
          </GlassPressable>

          {viewerRole === 'artist' &&
            booking.status === 'pending' &&
            onUpdateStatus && (
              <>
                <GlassPressable
                  onPress={() => onUpdateStatus('cancelled')}
                  className="rounded-full bg-white dark:bg-[#2D2428] border border-[#ECE3E6] dark:border-white/10 px-3.5 py-2 active:opacity-80"
                >
                  <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4]">
                    Decline
                  </Text>
                </GlassPressable>
                <GlassPressable
                  onPress={() => onUpdateStatus('confirmed')}
                  className="rounded-full bg-[#E11D48] px-3.5 py-2 active:opacity-80"
                >
                  <Text className="text-xs font-bold text-white">Accept</Text>
                </GlassPressable>
              </>
            )}

          {viewerRole === 'artist' &&
            booking.status === 'confirmed' &&
            onUpdateStatus && (
              <GlassPressable
                onPress={() => onUpdateStatus('completed')}
                className="rounded-full bg-[#1C1418] dark:bg-[#43393E] px-3.5 py-2 active:opacity-80"
              >
                <Text className="text-xs font-bold text-white">Complete</Text>
              </GlassPressable>
            )}

          {viewerRole === 'manager' &&
            (booking.status === 'pending' || booking.status === 'confirmed') && (
              <>
                {onTriggerSos && (
                  <GlassPressable
                    onPress={onTriggerSos}
                    className="flex-row items-center gap-1 rounded-full bg-[#F04E14] px-3.5 py-2 active:opacity-80"
                  >
                    <Radio size={12} color="#FFF" />
                    <Text className="text-xs font-bold text-white">SOS</Text>
                  </GlassPressable>
                )}
                {onUpdateStatus && (
                  <GlassPressable
                    onPress={() => onUpdateStatus('cancelled')}
                    className="rounded-full bg-white dark:bg-[#2D2428] border border-[#ECE3E6] dark:border-white/10 px-3 py-2 active:opacity-80"
                  >
                    <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4]">
                      Cancel
                    </Text>
                  </GlassPressable>
                )}
              </>
            )}

          {viewerRole === 'manager' &&
            booking.status === 'confirmed' &&
            !booking.advance_paid &&
            onMarkAdvancePaid && (
              <Pressable
                onPress={onMarkAdvancePaid}
                className="rounded-full bg-[#ECFDF5] dark:bg-[#10B981]/15 border border-[#A7F3D0] dark:border-[#10B981]/40 px-3 py-2 active:opacity-80"
              >
                <Text className="text-xs font-bold text-[#047857] dark:text-[#6EE7B7]">
                  Mark Advance Paid
                </Text>
              </Pressable>
            )}

          {viewerRole === 'manager' &&
            booking.status === 'confirmed' &&
            onUpdateStatus && (
              <GlassPressable
                onPress={() => onUpdateStatus('completed')}
                className="rounded-full bg-[#1C1418] dark:bg-[#43393E] px-3 py-2 active:opacity-80"
              >
                <Text className="text-xs font-bold text-white">Complete</Text>
              </GlassPressable>
            )}

          {viewerRole === 'manager' &&
            booking.status === 'completed' &&
            !hasReview &&
            onLeaveReview && (
              <GlassPressable
                onPress={onLeaveReview}
                className="flex-row items-center gap-1 rounded-full bg-[#E11D48] px-3.5 py-2 active:opacity-80"
              >
                <Star size={12} color="#FFFFFF" fill="#FFFFFF" />
                <Text className="text-xs font-bold text-white">Review</Text>
              </GlassPressable>
            )}

          {viewerRole === 'artist' &&
            booking.status === 'completed' &&
            onRateService && (
              <GlassPressable
                onPress={onRateService}
                className={`flex-row items-center gap-1 rounded-full px-3.5 py-2 active:opacity-80 ${
                  hasArtistFeedback
                    ? 'bg-[#FFF0F3] dark:bg-[#E11D48]/20 border border-[#FFC9D3] dark:border-[#E11D48]/40'
                    : 'bg-[#E11D48]'
                }`}
              >
                <Star
                  size={12}
                  color={hasArtistFeedback ? '#E11D48' : '#FFFFFF'}
                  fill={hasArtistFeedback ? '#E11D48' : '#FFFFFF'}
                />
                <Text
                  className={`text-xs font-bold ${
                    hasArtistFeedback ? 'text-[#E11D48] dark:text-[#FF8FA5]' : 'text-white'
                  }`}
                >
                  {hasArtistFeedback ? 'Edit Feedback' : 'Rate & Feedback'}
                </Text>
              </GlassPressable>
            )}
        </View>
      </View>
    </View>
  );
}
