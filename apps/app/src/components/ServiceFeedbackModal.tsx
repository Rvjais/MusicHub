import { CheckCircle2, Star, X } from 'lucide-react-native';
import { GlassPressable } from '@/components/glass';
import { InkIcon } from '@/components/InkIcon';
import React, { useState } from 'react';
import { Modal, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { dropShadow } from '@/theme/glass';
import { KeyboardLift } from '@/components/keyboard';
import { useCoversApp } from '@/lib/calls/covering';
import { tr } from '@/lib/i18n';

interface ServiceFeedbackModalProps {
  visible: boolean;
  title: string;
  subtitle: string;
  helperNote?: string;
  initialRating?: number;
  initialComment?: string;
  placeholder: string;
  submitLabel: string;
  cancelLabel?: string;
  saving?: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onSubmit: (rating: number, comment: string) => void | Promise<void>;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Needs improvement',
  2: 'Below expectations',
  3: 'Good service',
  4: 'Very strong set',
  5: 'Exceptional delivery',
};

function ServiceFeedbackForm({
  title,
  subtitle,
  helperNote,
  initialRating = 5,
  initialComment = '',
  placeholder,
  submitLabel,
  cancelLabel = tr('Cancel'),
  saving = false,
  errorMessage = null,
  onClose,
  onSubmit,
}: ServiceFeedbackModalProps) {
  const [rating, setRating] = useState(initialRating || 5);
  const [comment, setComment] = useState(initialComment || '');

  return (
    <KeyboardLift className="flex-1 bg-stone-950/55 justify-end sm:justify-center p-4">
      <View
        className="bg-white/90 dark:bg-[#1D1519]/95 border border-white/60 dark:border-white/10 rounded-3xl p-6 max-w-md w-full self-center"
        style={dropShadow({
          shadowColor: '#1C1418',
          shadowOpacity: 0.18,
          shadowRadius: 34,
          shadowOffset: { width: 0, height: 18 },
        })}
      >
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <Text className="font-display text-lg font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
              {tr(title)}
            </Text>
            <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-0.5">
              {tr(subtitle)}
            </Text>
          </View>
          <GlassPressable
            onPress={onClose}
            className="h-8 w-8 rounded-full bg-white dark:bg-[#2D2428] items-center justify-center"
          >
            <InkIcon icon={X} size={15} />
          </GlassPressable>
        </View>

        {helperNote ? (
          <View className="mt-3 rounded-2xl bg-[#ECFDF5] dark:bg-[#10B981]/15 border border-[#A7F3D0] dark:border-[#10B981]/40 px-3 py-2 flex-row items-center gap-2">
            <CheckCircle2 size={14} color="#047857" />
            <Text className="text-[11px] font-bold text-[#047857] dark:text-[#6EE7B7] flex-1">
              {tr(helperNote)}
            </Text>
          </View>
        ) : null}

        <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mt-4 mb-1.5">
          {tr('Star Rating ({0})', tr(RATING_LABELS[rating] || 'Select rating'))}
        </Text>
        <View className="flex-row gap-2 mb-4">
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable
              key={n}
              onPress={() => setRating(n)}
              className="p-1"
            >
              <Star
                size={28}
                color={n <= rating ? '#FCB404' : '#DACFD4'}
                fill={n <= rating ? '#FCB404' : 'transparent'}
              />
            </Pressable>
          ))}
        </View>

        <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1.5">
          {tr('Performance & Service Feedback')}
        </Text>
        <TextInput
          value={comment}
          onChangeText={setComment}
          multiline
          textAlignVertical="top"
          numberOfLines={4}
          placeholder={tr(placeholder)}
          placeholderTextColor="#A89BA1"
          className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] p-3.5 text-sm text-[#1C1418] dark:text-[#F7F1F3] min-h-24 mb-4"
          style={
            Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : undefined
          }
        />

        {errorMessage ? (
          <Text className="text-xs font-bold text-[#C2390A] dark:text-[#FFAE8C] mb-3">
            {tr(errorMessage)}
          </Text>
        ) : null}

        <View className="flex-row gap-2.5">
          <GlassPressable
            onPress={onClose}
            className="flex-1 rounded-full bg-white dark:bg-[#2D2428] py-3 items-center"
          >
            <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4]">
              {tr(cancelLabel)}
            </Text>
          </GlassPressable>
          <GlassPressable
            disabled={saving}
            onPress={() => void onSubmit(rating, comment)}
            className="flex-1 rounded-full bg-[#E11D48] py-3 items-center active:opacity-90"
          >
            <Text className="text-xs font-bold text-white">
              {saving ? tr('Saving...') : tr(submitLabel)}
            </Text>
          </GlassPressable>
        </View>
      </View>
    </KeyboardLift>
  );
}

export function ServiceFeedbackModal(props: ServiceFeedbackModalProps) {
  useCoversApp(props.visible);
  if (!props.visible) return null;

  return (
    <Modal
      visible
      transparent
      animationType="slide"
      onRequestClose={props.onClose}
    >
      <ServiceFeedbackForm
        key={`${props.title}-${props.subtitle}-${props.initialRating ?? 5}-${props.initialComment ?? ''}`}
        {...props}
      />
    </Modal>
  );
}
