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
    <View className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 mb-3">
      <View className="flex-row items-start justify-between gap-2">
        <View className="flex-row items-center gap-1.5 flex-wrap flex-1">
          <View className="rounded-full bg-[#EEF4FF] border border-[#C7D7FE] px-2.5 py-0.5">
            <Text className="text-[11px] font-bold text-[#1B5EFF]">
              {event.event_type}
            </Text>
          </View>
          <View className="rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 flex-row items-center gap-1">
            <CheckCircle2 size={10} color="#047857" />
            <Text className="text-[10px] font-bold text-[#047857]">
              Verified Event
            </Text>
          </View>
          {event.is_sos_booking && (
            <View className="rounded-full bg-[#EF4444] px-2 py-0.5 flex-row items-center gap-1">
              <Radio size={9} color="#FFFFFF" />
              <Text className="text-[10px] font-bold text-white">
                SOS Rescue
              </Text>
            </View>
          )}
        </View>

        {typeof event.agreed_price === 'number' && event.agreed_price > 0 ? (
          <Text className="text-xs font-extrabold text-[#0F172A]">
            {formatINR(event.agreed_price)}
          </Text>
        ) : null}
      </View>

      <View className="mt-2.5 gap-1">
        <View className="flex-row items-center gap-1.5">
          <MapPin size={12} color="#64748B" />
          <Text className="text-xs font-bold text-[#0F172A] flex-1">
            {event.venue_address}, {event.city}
          </Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <Calendar size={12} color="#64748B" />
          <Text className="text-[11px] text-[#64748B]">
            {formatEventDate(event.event_date)}
            {event.manager_name ? ` · Organizer: ${event.manager_name}` : ''}
          </Text>
        </View>
      </View>

      {event.manager_rating || event.manager_feedback ? (
        <View className="mt-3 rounded-xl bg-white border border-[#E5EAF2] p-3">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-[11px] font-extrabold text-[#0F172A]">
              Organizer Review
            </Text>
            {typeof event.manager_rating === 'number' ? (
              <View className="flex-row items-center gap-1 rounded-full bg-[#FFFBEB] border border-[#FDE68A] px-2 py-0.5">
                <Star size={10} color="#F59E0B" fill="#F59E0B" />
                <Text className="text-[11px] font-bold text-[#0F172A]">
                  {event.manager_rating}.0
                </Text>
              </View>
            ) : null}
          </View>
          {event.manager_feedback ? (
            <Text className="text-xs text-[#475569] mt-1 leading-5">
              “{event.manager_feedback}”
            </Text>
          ) : null}
        </View>
      ) : null}

      {event.artist_rating || event.artist_feedback ? (
        <View className="mt-2 rounded-xl bg-[#EEF4FF]/60 border border-[#C7D7FE] p-3">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-[11px] font-extrabold text-[#1B5EFF]">
              Artist Service Rating & Feedback
            </Text>
            {typeof event.artist_rating === 'number' ? (
              <View className="flex-row items-center gap-1 rounded-full bg-white border border-[#C7D7FE] px-2 py-0.5">
                <Star size={10} color="#1B5EFF" fill="#1B5EFF" />
                <Text className="text-[11px] font-bold text-[#1B5EFF]">
                  {event.artist_rating}.0
                </Text>
              </View>
            ) : null}
          </View>
          {event.artist_feedback ? (
            <Text className="text-xs text-[#0F172A] mt-1 leading-5">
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
              ? 'bg-white border border-[#C7D7FE]'
              : 'bg-[#1B5EFF]'
          }`}
        >
          <Star
            size={12}
            color={event.artist_rating ? '#1B5EFF' : '#FFFFFF'}
            fill={event.artist_rating ? '#1B5EFF' : '#FFFFFF'}
          />
          <Text
            className={`text-xs font-bold ${
              event.artist_rating ? 'text-[#1B5EFF]' : 'text-white'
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
