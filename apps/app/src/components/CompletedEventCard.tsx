import { Calendar, CheckCircle2, MapPin, Radio, Star } from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  formatEventDate,
  formatINR,
  type CompletedEventItem,
} from '@showwale/shared';

interface CompletedEventCardProps {
  event: CompletedEventItem;
  onRateService?: () => void;
}

export function CompletedEventCard({
  event,
  onRateService,
}: CompletedEventCardProps) {
  return (
    <View
      className="rounded-2xl border border-white/60 dark:border-white/10 bg-white/80 dark:bg-[#241B1F]/80 p-4 mb-3"
      style={{
        shadowColor: '#2D2428',
        shadowOpacity: 0.08,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
        elevation: 3,
      }}
    >
      <View className="flex-row items-start justify-between gap-2">
        <View className="flex-row items-center gap-1.5 flex-wrap flex-1">
          <View className="rounded-full bg-[#FFF0F3] dark:bg-[#E11D48]/20 border border-[#FFC9D3] dark:border-[#E11D48]/40 px-2.5 py-0.5">
            <Text className="text-[11px] font-bold text-[#E11D48] dark:text-[#FF8FA5]">
              {event.event_type}
            </Text>
          </View>
          <View className="rounded-full bg-[#ECFDF5] dark:bg-[#10B981]/15 border border-[#A7F3D0] dark:border-[#10B981]/40 px-2.5 py-0.5 flex-row items-center gap-1">
            <CheckCircle2 size={10} color="#047857" />
            <Text className="text-[10px] font-bold text-[#047857] dark:text-[#6EE7B7]">
              Verified Event
            </Text>
          </View>
          {event.is_sos_booking && (
            <View className="rounded-full bg-[#F04E14] px-2 py-0.5 flex-row items-center gap-1">
              <Radio size={9} color="#FFFFFF" />
              <Text className="text-[10px] font-bold text-white">
                SOS Rescue
              </Text>
            </View>
          )}
        </View>

        {typeof event.agreed_price === 'number' && event.agreed_price > 0 ? (
          <Text className="text-xs font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
            {formatINR(event.agreed_price)}
          </Text>
        ) : null}
      </View>

      <View className="mt-2.5 gap-1">
        <View className="flex-row items-center gap-1.5">
          <MapPin size={12} color="#786C72" />
          <Text className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3] flex-1">
            {event.venue_address}, {event.city}
          </Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <Calendar size={12} color="#786C72" />
          <Text className="text-[11px] text-[#786C72] dark:text-[#A89BA1]">
            {formatEventDate(event.event_date)}
            {event.manager_name ? ` · Organizer: ${event.manager_name}` : ''}
          </Text>
        </View>
      </View>

      {event.manager_rating || event.manager_feedback ? (
        <View className="mt-3 rounded-xl bg-white/60 dark:bg-white/[0.07] border border-white/50 dark:border-white/10 p-3">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-[11px] font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
              Organizer Review
            </Text>
            {typeof event.manager_rating === 'number' ? (
              <View className="flex-row items-center gap-1 rounded-full bg-[#FFF8E1] dark:bg-[#FCB404]/15 border border-[#FFE08A] dark:border-[#FCB404]/40 px-2 py-0.5">
                <Star size={10} color="#FCB404" fill="#FCB404" />
                <Text className="text-[11px] font-bold text-[#1C1418] dark:text-[#F7F1F3]">
                  {event.manager_rating}.0
                </Text>
              </View>
            ) : null}
          </View>
          {event.manager_feedback ? (
            <Text className="text-xs text-[#594E54] dark:text-[#DACFD4] mt-1 leading-5">
              “{event.manager_feedback}”
            </Text>
          ) : null}
        </View>
      ) : null}

      {event.artist_rating || event.artist_feedback ? (
        <View className="mt-2 rounded-xl bg-[#FFF0F3]/60 dark:bg-[#E11D48]/15 border border-[#FFC9D3] dark:border-[#E11D48]/40 p-3">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-[11px] font-extrabold text-[#E11D48] dark:text-[#FF8FA5]">
              Artist Service Rating & Feedback
            </Text>
            {typeof event.artist_rating === 'number' ? (
              <View className="flex-row items-center gap-1 rounded-full bg-white dark:bg-[#1D1519] border border-[#FFC9D3] dark:border-[#E11D48]/40 px-2 py-0.5">
                <Star size={10} color="#E11D48" fill="#E11D48" />
                <Text className="text-[11px] font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                  {event.artist_rating}.0
                </Text>
              </View>
            ) : null}
          </View>
          {event.artist_feedback ? (
            <Text className="text-xs text-[#1C1418] dark:text-[#F7F1F3] mt-1 leading-5">
              {event.artist_feedback}
            </Text>
          ) : null}
        </View>
      ) : null}

      {onRateService ? (
        <Pressable
          onPress={onRateService}
          className={`mt-3 self-start flex-row items-center gap-1.5 rounded-full px-3.5 py-2 active:opacity-85 ${
            event.artist_rating
              ? 'bg-white dark:bg-[#1D1519] border border-[#FFC9D3] dark:border-[#E11D48]/40'
              : 'bg-[#E11D48]'
          }`}
        >
          <Star
            size={12}
            color={event.artist_rating ? '#E11D48' : '#FFFFFF'}
            fill={event.artist_rating ? '#E11D48' : '#FFFFFF'}
          />
          <Text
            className={`text-xs font-bold ${
              event.artist_rating ? 'text-[#E11D48] dark:text-[#FF8FA5]' : 'text-white'
            }`}
          >
            {event.artist_rating
              ? 'Update Service Rating & Feedback'
              : 'Rate Service & Add Feedback'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
