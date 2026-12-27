import { Check, ChevronDown, ChevronUp } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { tr } from '@/lib/i18n';

/** A dropdown. The list opens below the field and pushes the form down. */
export function SelectField({
  label,
  placeholder,
  options,
  selected,
  onChange,
  multiple = false,
  hint,
}: {
  label: string;
  placeholder: string;
  options: readonly string[];
  selected: string[];
  onChange: (next: string[]) => void;
  /** Lets people pick several; the list stays open until they close it. */
  multiple?: boolean;
  hint?: string;
}) {
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronUp : ChevronDown;

  const pick = (option: string) => {
    if (!multiple) {
      onChange([option]);
      setOpen(false);
    } else {
      onChange(
        selected.includes(option) ? selected.filter((s) => s !== option) : [...selected, option]
      );
    }
  };

  const chosen = selected.map((option) => tr(option)).join(', ') || tr(placeholder);

  return (
    <View className="mb-3.5">
      <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1.5">
        {tr(label)}
      </Text>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={`${tr(label)}: ${chosen}`}
        accessibilityState={{ expanded: open }}
        className={`flex-row items-center gap-2 rounded-2xl border bg-white dark:bg-white/[0.07] px-4 py-3.5 ${
          open ? 'border-[#E11D48]' : 'border-[#E6DADF] dark:border-white/15'
        }`}
      >
        <Text
          className={`flex-1 text-sm ${
            selected.length > 0 ? 'text-[#1C1418] dark:text-[#F7F1F3]' : 'text-[#A89BA1]'
          }`}
        >
          {chosen}
        </Text>
        <Chevron size={16} color="#A89BA1" />
      </Pressable>

      {open && (
        <ScrollView
          nestedScrollEnabled
          className="mt-1.5"
          style={options.length > 16 ? { maxHeight: 280 } : null}
        >
          <OptionList
            options={options}
            selected={selected}
            onPick={pick}
            multiple={multiple}
            onDone={() => setOpen(false)}
          />
        </ScrollView>
      )}
      {hint && !open && (
        <Text className="mt-1 text-[11px] text-[#786C72] dark:text-[#A89BA1]">{tr(hint)}</Text>
      )}
    </View>
  );
}

/** The open part of a dropdown. */
export function OptionList({
  options,
  selected,
  onPick,
  multiple = false,
  onDone,
}: {
  options: readonly string[];
  selected: string[];
  onPick: (option: string) => void;
  multiple?: boolean;
  onDone?: () => void;
}) {
  // Keeps an older choice that is no longer in the list visible and removable.
  const all = [...options, ...selected.filter((s) => !options.includes(s))];

  return (
    <View className="rounded-2xl border border-[#ECE3E6] dark:border-white/10 bg-white dark:bg-[#2A2024] py-1.5">
      {all.map((option) => {
        const active = selected.includes(option);
        return (
          <Pressable
            key={option}
            onPress={() => onPick(option)}
            accessibilityRole={multiple ? 'checkbox' : 'radio'}
            accessibilityLabel={tr(option)}
            accessibilityState={{ checked: active }}
            className="flex-row items-center gap-3 px-4 py-2.5 active:opacity-70"
          >
            <View
              className={`h-5 w-5 items-center justify-center border ${
                multiple ? 'rounded-md' : 'rounded-full'
              } ${
                active ? 'bg-[#E11D48] border-[#E11D48]' : 'border-[#CDBFC5] dark:border-white/30'
              }`}
            >
              {active && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
            </View>
            <Text
              className={`flex-1 text-sm text-[#1C1418] dark:text-[#F7F1F3] ${
                active ? 'font-bold' : ''
              }`}
            >
              {tr(option)}
            </Text>
          </Pressable>
        );
      })}
      {multiple && (
        <Pressable
          onPress={onDone}
          accessibilityRole="button"
          className="mx-4 mt-1.5 mb-1.5 items-center rounded-full border border-[#FFC9D3] dark:border-[#E11D48]/40 bg-[#FFF0F3] dark:bg-[#E11D48]/20 py-2 active:opacity-80"
        >
          <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">{tr('Done')}</Text>
        </Pressable>
      )}
    </View>
  );
}
