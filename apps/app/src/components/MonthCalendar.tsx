import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { formatEventDate, formatMonth, toDayKey } from '@showwale/shared';
import { Expand, TurnArrow } from '@/components/motion';
import { tr } from '@/lib/i18n';

export type DayMark = 'busy' | 'show';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS_AHEAD = 12;

/** One month at a time. Past days can't be picked. */
export function MonthCalendar({
  selected,
  marks = {},
  onPick,
  isBlocked,
}: {
  /** YYYY-MM-DD */
  selected?: string;
  marks?: Record<string, DayMark>;
  onPick: (day: string) => void;
  /** Days that can't be picked, besides past ones. */
  isBlocked?: (day: string) => boolean;
}) {
  const now = new Date();
  const today = toDayKey(now);
  const [offset, setOffset] = useState(() => {
    if (!selected) return 0;
    const [year, month] = selected.split('-').map(Number);
    return Math.max(0, (year - now.getFullYear()) * 12 + month - 1 - now.getMonth());
  });

  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const blanks = (first.getDay() + 6) % 7;
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: count }, (_, i) =>
    toDayKey(new Date(first.getFullYear(), first.getMonth(), i + 1))
  );

  const arrow = (step: 1 | -1) => {
    const disabled = step === -1 ? offset === 0 : offset >= MONTHS_AHEAD;
    const Icon = step === -1 ? ChevronLeft : ChevronRight;
    return (
      <Pressable
        disabled={disabled}
        onPress={() => setOffset((v) => v + step)}
        accessibilityRole="button"
        accessibilityLabel={step === -1 ? tr('Previous month') : tr('Next month')}
        className={`h-9 w-9 items-center justify-center rounded-full border border-[#E6DADF] dark:border-white/15 active:opacity-70 ${
          disabled ? 'opacity-30' : ''
        }`}
      >
        <Icon size={16} color="#E11D48" />
      </Pressable>
    );
  };

  return (
    <View>
      <View className="mb-2 flex-row items-center justify-between">
        {arrow(-1)}
        <Text className="font-display text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
          {formatMonth(first)}
        </Text>
        {arrow(1)}
      </View>
      <View className="flex-row flex-wrap">
        {WEEKDAYS.map((name) => (
          <View key={name} style={{ width: `${100 / 7}%` }} className="items-center py-1">
            <Text className="text-[10px] font-bold text-[#A89BA1]">{tr(name)}</Text>
          </View>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <View key={`blank-${i}`} style={{ width: `${100 / 7}%` }} />
        ))}
        {days.map((day) => {
          const mark = marks[day];
          const active = day === selected;
          const disabled = day < today || Boolean(isBlocked?.(day));
          const fill = active
            ? 'bg-[#E11D48]'
            : mark === 'show'
              ? 'bg-[#D1FAE5] dark:bg-[#10B981]/30'
              : mark === 'busy'
                ? 'bg-[#FFDDE4] dark:bg-[#E11D48]/35'
                : '';
          return (
            <View key={day} style={{ width: `${100 / 7}%` }} className="items-center py-0.5">
              <Pressable
                disabled={disabled}
                onPress={() => onPick(day)}
                accessibilityRole="button"
                accessibilityLabel={[
                  formatEventDate(`${day}T12:00:00`),
                  mark === 'show' ? tr('Show') : mark === 'busy' ? tr('Busy') : '',
                ]
                  .filter(Boolean)
                  .join(', ')}
                accessibilityState={{ selected: active, disabled }}
                className={`h-10 w-10 items-center justify-center rounded-full active:opacity-70 ${fill} ${
                  day === today && !active ? 'border border-[#E11D48]' : ''
                }`}
              >
                <Text
                  className={`text-[13px] font-bold ${
                    active
                      ? 'text-white'
                      : disabled
                        ? 'text-[#CDBFC5] dark:text-white/25'
                        : 'text-[#1C1418] dark:text-[#F7F1F3]'
                  } ${mark === 'busy' && !active ? 'line-through' : ''}`}
                >
                  {Number(day.slice(8))}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function CalendarKey({ marks }: { marks: { mark: DayMark; label: string }[] }) {
  return (
    <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1.5">
      {marks.map(({ mark, label }) => (
        <View key={mark} className="flex-row items-center gap-1.5">
          <View
            className={`h-3 w-3 rounded-full ${
              mark === 'show'
                ? 'bg-[#A7F3D0] dark:bg-[#10B981]/60'
                : 'bg-[#FFB3C1] dark:bg-[#E11D48]/60'
            }`}
          />
          <Text className="text-[11px] text-[#786C72] dark:text-[#A89BA1]">{tr(label)}</Text>
        </View>
      ))}
    </View>
  );
}

/** A form field that opens the calendar below it. */
export function DateField({
  label,
  value,
  onChange,
  marks,
  isBlocked,
  children,
}: {
  label: string;
  /** YYYY-MM-DD, or '' while nothing is chosen. */
  value: string;
  onChange: (day: string) => void;
  marks?: Record<string, DayMark>;
  isBlocked?: (day: string) => boolean;
  /** Shown under the open calendar. */
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const text = value ? formatEventDate(`${value}T12:00:00`) : tr('Choose a date');

  return (
    <View className="mb-3.5">
      <Text className="mb-1.5 text-xs font-bold text-[#594E54] dark:text-[#DACFD4]">
        {tr(label)}
      </Text>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={`${tr(label)}: ${text}`}
        accessibilityState={{ expanded: open }}
        className={`flex-row items-center gap-2 rounded-2xl border bg-white dark:bg-white/[0.07] px-4 py-3.5 ${
          open ? 'border-[#E11D48]' : 'border-[#E6DADF] dark:border-white/15'
        }`}
      >
        <Text
          className={`flex-1 text-sm ${value ? 'text-[#1C1418] dark:text-[#F7F1F3]' : 'text-[#A89BA1]'}`}
        >
          {tr(text)}
        </Text>
        <TurnArrow open={open} />
      </Pressable>
      <Expand open={open} style={{ paddingTop: 6 }}>
        <View className="rounded-2xl border border-[#ECE3E6] dark:border-white/10 bg-white dark:bg-[#2A2024] p-3">
          <MonthCalendar
            selected={value || undefined}
            marks={marks}
            isBlocked={isBlocked}
            onPick={(day) => {
              onChange(day);
              setOpen(false);
            }}
          />
          {children}
        </View>
      </Expand>
    </View>
  );
}
