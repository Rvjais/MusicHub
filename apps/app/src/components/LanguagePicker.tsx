import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { LANGUAGES, setLanguage, tr, useLanguage } from '@/lib/i18n';

/** `onPhoto`: white pills, for when the picker sits on a dark picture. */
export function LanguagePicker({ onPhoto = false }: { onPhoto?: boolean }) {
  const current = useLanguage();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={tr('Language')}
      className={`flex-row flex-wrap gap-2 ${onPhoto ? 'justify-center' : ''}`}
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
              onPhoto
                ? active
                  ? 'border-white bg-white'
                  : 'border-white/45 bg-black/25'
                : active
                  ? 'border-[#E11D48] bg-[#FFF0F3] dark:bg-[#E11D48]/20'
                  : 'border-[#E6DADF] dark:border-white/15'
            }`}
          >
            <Text
              className={`text-xs font-bold ${
                onPhoto
                  ? active
                    ? 'text-[#E11D48]'
                    : 'text-white'
                  : active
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
