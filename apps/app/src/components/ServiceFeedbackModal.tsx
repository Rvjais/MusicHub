import { CheckCircle2, Star, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';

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
  cancelLabel = 'Cancel',
  saving = false,
  errorMessage = null,
  onClose,
  onSubmit,
}: ServiceFeedbackModalProps) {
  const [rating, setRating] = useState(initialRating || 5);
  const [comment, setComment] = useState(initialComment || '');

  return (
    <View className="flex-1 bg-slate-950/55 justify-end sm:justify-center p-4">
      <View className="bg-white border border-[#E5EAF2] rounded-3xl p-6 max-w-md w-full self-center shadow-2xl">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <Text className="font-display text-lg font-extrabold text-[#0F172A]">
              {title}
            </Text>
            <Text className="text-xs text-[#64748B] mt-0.5">{subtitle}</Text>
          </View>
          <Pressable
            onPress={onClose}
            className="h-8 w-8 rounded-full bg-[#F1F5F9] items-center justify-center"
          >
            <X size={15} color="#0F172A" />
          </Pressable>
        </View>

        {helperNote ? (
          <View className="mt-3 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-2 flex-row items-center gap-2">
            <CheckCircle2 size={14} color="#047857" />
            <Text className="text-[11px] font-bold text-[#047857] flex-1">
              {helperNote}
            </Text>
          </View>
        ) : null}

        <Text className="text-xs font-bold text-[#475569] mt-4 mb-1.5">
          Star Rating ({RATING_LABELS[rating] || 'Select rating'})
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
                color={n <= rating ? '#F59E0B' : '#CBD5E1'}
                fill={n <= rating ? '#F59E0B' : 'transparent'}
              />
            </Pressable>
          ))}
        </View>

        <Text className="text-xs font-bold text-[#475569] mb-1.5">
          Performance & Service Feedback
        </Text>
        <TextInput
          value={comment}
          onChangeText={setComment}
          multiline
          numberOfLines={4}
          placeholder={placeholder}
          placeholderTextColor="#94A3B8"
          className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm text-[#0F172A] min-h-24 mb-4"
        />

        {errorMessage ? (
          <Text className="text-xs font-bold text-[#DC2626] mb-3">
            {errorMessage}
          </Text>
        ) : null}

        <View className="flex-row gap-2.5">
          <Pressable
            onPress={onClose}
            className="flex-1 rounded-full bg-[#F1F5F9] py-3 items-center"
          >
            <Text className="text-xs font-bold text-[#475569]">
              {cancelLabel}
            </Text>
          </Pressable>
          <Pressable
            disabled={saving}
            onPress={() => void onSubmit(rating, comment)}
            className="flex-1 rounded-full bg-[#1B5EFF] py-3 items-center active:opacity-90"
          >
            <Text className="text-xs font-bold text-white">
              {saving ? 'Saving...' : submitLabel}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export function ServiceFeedbackModal(props: ServiceFeedbackModalProps) {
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
