import {
  Calendar,
  MapPin,
  MessageSquare,
  Radio,
  Star,
} from 'lucide-react-native';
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
    bg: 'bg-[#FEF3C7]',
    border: 'border-[#FDE68A]',
    text: 'text-[#B45309]',
    label: 'Pending',
  },
  confirmed: {
    bg: 'bg-[#EEF4FF]',
    border: 'border-[#C7D7FE]',
    text: 'text-[#1B5EFF]',
    label: 'Confirmed',
  },
  completed: {
    bg: 'bg-[#ECFDF5]',
    border: 'border-[#A7F3D0]',
    text: 'text-[#047857]',
    label: 'Completed',
  },
  cancelled: {
    bg: 'bg-[#F1F5F9]',
    border: 'border-[#E2E8F0]',
    text: 'text-[#64748B]',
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
    <View className="bg-white rounded-3xl border border-[#E5EAF2] p-4 mb-3.5 shadow-sm">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <View className="flex-row items-center gap-2 flex-wrap">
            <Text className="font-display text-base font-extrabold text-[#0F172A]">
              {counterpartyName}
            </Text>
            {booking.is_sos_booking && (
              <View className="bg-[#EF4444] px-2 py-0.5 rounded-full flex-row items-center gap-1">
                <Radio size={10} color="#FFF" />
                <Text className="text-[10px] font-bold text-white">
                  SOS Claimed
                </Text>
              </View>
            )}
            {booking.advance_paid && (
              <View className="bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 rounded-full">
                <Text className="text-[10px] font-bold text-[#047857]">
                  Advance Paid
                </Text>
              </View>
            )}
          </View>
          <Text className="text-xs font-medium text-[#64748B] mt-0.5">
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

      <View className="mt-3 bg-[#F8FAFC] rounded-2xl p-3.5 border border-[#E2E8F0] gap-1.5">
        <View className="flex-row items-center gap-2">
          <Calendar size={14} color="#1B5EFF" />
          <Text className="text-xs font-bold text-[#0F172A]">
            {formatEventDate(booking.event_date)} ·{' '}
            {formatEventTime(booking.event_date)}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <MapPin size={14} color="#64748B" />
          <Text className="text-xs text-[#475569] flex-1" numberOfLines={2}>
            {booking.venue_address}, {booking.city}
          </Text>
        </View>
        {booking.notes ? (
          <Text className="text-xs text-[#64748B] mt-1 italic">
            “{booking.notes}”
          </Text>
        ) : null}
      </View>

      <View className="flex-row items-center justify-between mt-3 pt-3 border-t border-[#E5EAF2]">
        <View>
          <Text className="text-[11px] font-medium text-[#64748B]">
            Agreed Fee
          </Text>
          <Text className="font-display text-lg font-extrabold text-[#0F172A]">
            {formatINR(booking.agreed_price)}
          </Text>
        </View>

        <View className="flex-row items-center gap-2 flex-wrap justify-end">
          <Pressable
            onPress={onChat}
            className="flex-row items-center gap-1.5 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] px-3.5 py-2 active:opacity-80"
          >
            <MessageSquare size={13} color="#0F172A" />
            <Text className="text-xs font-bold text-[#0F172A]">Chat</Text>
          </Pressable>

          {viewerRole === 'artist' &&
            booking.status === 'pending' &&
            onUpdateStatus && (
              <>
                <Pressable
                  onPress={() => onUpdateStatus('cancelled')}
                  className="rounded-full bg-[#F1F5F9] border border-[#E2E8F0] px-3.5 py-2 active:opacity-80"
                >
                  <Text className="text-xs font-bold text-[#475569]">
                    Decline
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => onUpdateStatus('confirmed')}
                  className="rounded-full bg-[#1B5EFF] px-3.5 py-2 active:opacity-80"
                >
                  <Text className="text-xs font-bold text-white">Accept</Text>
                </Pressable>
              </>
            )}

          {viewerRole === 'artist' &&
            booking.status === 'confirmed' &&
            onUpdateStatus && (
              <Pressable
                onPress={() => onUpdateStatus('completed')}
                className="rounded-full bg-[#0F172A] px-3.5 py-2 active:opacity-80"
              >
                <Text className="text-xs font-bold text-white">Complete</Text>
              </Pressable>
            )}

          {viewerRole === 'manager' &&
            (booking.status === 'pending' || booking.status === 'confirmed') && (
              <>
                {onTriggerSos && (
                  <Pressable
                    onPress={onTriggerSos}
                    className="flex-row items-center gap-1 rounded-full bg-[#EF4444] px-3.5 py-2 active:opacity-80"
                  >
                    <Radio size={12} color="#FFF" />
                    <Text className="text-xs font-bold text-white">SOS</Text>
                  </Pressable>
                )}
                {onUpdateStatus && (
                  <Pressable
                    onPress={() => onUpdateStatus('cancelled')}
                    className="rounded-full bg-[#F1F5F9] border border-[#E2E8F0] px-3 py-2 active:opacity-80"
                  >
                    <Text className="text-xs font-bold text-[#475569]">
                      Cancel
                    </Text>
                  </Pressable>
                )}
              </>
            )}

          {viewerRole === 'manager' &&
            booking.status === 'confirmed' &&
            !booking.advance_paid &&
            onMarkAdvancePaid && (
              <Pressable
                onPress={onMarkAdvancePaid}
                className="rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-2 active:opacity-80"
              >
                <Text className="text-xs font-bold text-[#047857]">
                  Mark Advance Paid
                </Text>
              </Pressable>
            )}

          {viewerRole === 'manager' &&
            booking.status === 'confirmed' &&
            onUpdateStatus && (
              <Pressable
                onPress={() => onUpdateStatus('completed')}
                className="rounded-full bg-[#0F172A] px-3 py-2 active:opacity-80"
              >
                <Text className="text-xs font-bold text-white">Complete</Text>
              </Pressable>
            )}

          {viewerRole === 'manager' &&
            booking.status === 'completed' &&
            !hasReview &&
            onLeaveReview && (
              <Pressable
                onPress={onLeaveReview}
                className="flex-row items-center gap-1 rounded-full bg-[#1B5EFF] px-3.5 py-2 active:opacity-80"
              >
                <Star size={12} color="#FFFFFF" fill="#FFFFFF" />
                <Text className="text-xs font-bold text-white">Review</Text>
              </Pressable>
            )}

          {viewerRole === 'artist' &&
            booking.status === 'completed' &&
            onRateService && (
              <Pressable
                onPress={onRateService}
                className={`flex-row items-center gap-1 rounded-full px-3.5 py-2 active:opacity-80 ${
                  hasArtistFeedback
                    ? 'bg-[#EEF4FF] border border-[#C7D7FE]'
                    : 'bg-[#1B5EFF]'
                }`}
              >
                <Star
                  size={12}
                  color={hasArtistFeedback ? '#1B5EFF' : '#FFFFFF'}
                  fill={hasArtistFeedback ? '#1B5EFF' : '#FFFFFF'}
                />
                <Text
                  className={`text-xs font-bold ${
                    hasArtistFeedback ? 'text-[#1B5EFF]' : 'text-white'
                  }`}
                >
                  {hasArtistFeedback ? 'Edit Feedback' : 'Rate & Feedback'}
                </Text>
              </Pressable>
            )}
        </View>
      </View>
    </View>
  );
}
