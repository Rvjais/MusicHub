import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { LANGUAGES, setLanguage, tr, useLanguage } from '@/lib/i18n';

export function LanguagePicker() {
  const current = useLanguage();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={tr('Language')}
      className="flex-row flex-wrap gap-2"
    >
      {LANGUAGES.map(({ code, name }) => {
        const active = code === current;
        return (
          <Pressable
            key={code}
            onPress={() => setLanguage(code)}
            accessibilityRole="radio"
            accessibilityLabel={name}
            accessibilityState={{ checked: active }}
            className={`rounded-full border px-3.5 py-1.5 active:opacity-75 ${
              active
                ? 'border-[#E11D48] bg-[#FFF0F3] dark:bg-[#E11D48]/20'
                : 'border-[#E6DADF] dark:border-white/15'
            }`}
          >
            <Text
              className={`text-xs font-bold ${
                active
                  ? 'text-[#E11D48] dark:text-[#FF8FA5]'
                  : 'text-[#786C72] dark:text-[#A89BA1]'
              }`}
            >
              {name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
