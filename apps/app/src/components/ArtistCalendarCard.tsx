import { CalendarDays, ChevronDown, ChevronUp } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { toDayKey } from '@showwale/shared';
import { CalendarKey, MonthCalendar, type DayMark } from '@/components/MonthCalendar';
import { useShowWale } from '@/context/ShowWaleContext';
import { shadow } from '@/theme/glass';
import { tr } from '@/lib/i18n';

/** Where artists mark the days they can't perform. */
export function ArtistCalendarCard() {
  const { profile, bookings, busyDays, setDayBusy } = useShowWale();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const Chevron = open ? ChevronUp : ChevronDown;

  const marks = useMemo(() => {
    const all: Record<string, DayMark> = {};
    for (const day of busyDays) all[day] = 'busy';
    for (const b of bookings) {
      if (b.artist_id === profile?.id && b.status === 'confirmed') {
        all[toDayKey(new Date(b.event_date))] = 'show';
      }
    }
    return all;
  }, [busyDays, bookings, profile?.id]);

  const toggle = async (day: string) => {
    setError(null);
    const res = await setDayBusy(day, !busyDays.includes(day));
    if (res.error) setError(res.error);
  };

  return (
    <View
      className="mb-4 rounded-3xl border border-white/60 dark:border-white/10 bg-white/80 dark:bg-[#241B1F]/80 p-4"
      style={shadow.md}
    >
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={tr('My calendar')}
        accessibilityState={{ expanded: open }}
        className="flex-row items-center gap-3 active:opacity-80"
      >
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#FFF0F3] dark:bg-[#E11D48]/20">
          <CalendarDays size={18} color="#E11D48" />
        </View>
        <View className="flex-1">
          <Text className="font-display text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
            {tr('My calendar')}
          </Text>
          <Text className="mt-0.5 text-xs text-[#786C72] dark:text-[#A89BA1]">
            {tr('Mark the days you’re busy, so nobody can book you then.')}
          </Text>
        </View>
        <Chevron size={18} color="#A89BA1" />
      </Pressable>

      {open && (
        <View className="mt-4" style={{ maxWidth: 420 }}>
          <Text className="mb-3 text-xs text-[#594E54] dark:text-[#DACFD4]">
            {tr('Tap a day to mark it busy. Tap again to free it.')}
          </Text>
          <MonthCalendar
            marks={marks}
            isBlocked={(day) => marks[day] === 'show' && !busyDays.includes(day)}
            onPick={(day) => void toggle(day)}
          />
          <CalendarKey
            marks={[
              { mark: 'busy', label: tr('Busy') },
              { mark: 'show', label: tr('You have a show') },
            ]}
          />
          {error && (
            <Text className="mt-2 text-xs font-semibold text-[#C2390A] dark:text-[#FFAE8C]">
              {tr(error)}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}
