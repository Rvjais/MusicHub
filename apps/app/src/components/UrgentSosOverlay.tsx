import { useRouter } from 'expo-router';
import { MapPin, Radio, ShieldAlert, X, Zap } from 'lucide-react-native';
import React, { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { formatINR } from '@showwale/shared';
import { AppAudioBars } from '@/components/MusicMotion';
import { useShowWale } from '@/context/ShowWaleContext';

export function UrgentSosOverlay() {
  const router = useRouter();
  const {
    profile,
    incomingUrgentSos,
    dismissUrgentSos,
    claimSosAlert,
  } = useShowWale();
  const [claiming, setClaiming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (
    !incomingUrgentSos ||
    profile?.role !== 'artist' ||
    incomingUrgentSos.status !== 'open'
  ) {
    return null;
  }

  const handleClaim = async () => {
    setClaiming(true);
    setErrorMsg(null);
    const result = await claimSosAlert(incomingUrgentSos.id);
    setClaiming(false);

    if (result.success && result.manager_id) {
      router.push(`/chat/${result.manager_id}`);
      return;
    }

    setErrorMsg(result.error || 'Another artist just claimed this gig.');
  };

  return (
    <Modal visible transparent animationType="fade">
      <View className="flex-1 bg-slate-950/60 items-center justify-center p-5">
        <View className="w-full max-w-md rounded-3xl bg-white border border-[#FECACA] p-6 shadow-2xl">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5 bg-[#EF4444] px-3 py-1 rounded-full">
              <Radio size={12} color="#FFFFFF" />
              <Text className="text-[11px] font-bold text-white">
                Urgent SOS Broadcast
              </Text>
            </View>
            <Pressable
              onPress={dismissUrgentSos}
              className="h-8 w-8 rounded-full bg-[#F1F5F9] items-center justify-center"
            >
              <X size={16} color="#0F172A" />
            </Pressable>
          </View>

          <View className="mt-4 flex-row items-center justify-between gap-2">
            <Text className="font-display text-2xl font-extrabold text-[#0F172A] flex-1">
              {incomingUrgentSos.required_category} needed in{' '}
              {incomingUrgentSos.city}
            </Text>
            <AppAudioBars bars={5} height={22} color="#EF4444" />
          </View>

          <View className="mt-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-xs font-bold text-[#DC2626]">
                Guaranteed Payout
              </Text>
              <Text className="font-display text-2xl font-extrabold text-[#0F172A]">
                {formatINR(incomingUrgentSos.offered_price)}
              </Text>
            </View>

            <View className="flex-row items-center gap-1.5 mt-3">
              <MapPin size={14} color="#DC2626" />
              <Text className="text-sm font-semibold text-[#0F172A] flex-1">
                {incomingUrgentSos.venue_address}, {incomingUrgentSos.city}
              </Text>
            </View>

            {incomingUrgentSos.notes ? (
              <Text className="mt-2 text-xs text-[#475569] leading-5">
                {incomingUrgentSos.notes}
              </Text>
            ) : null}
          </View>

          {errorMsg ? (
            <View className="mt-3 flex-row items-center gap-2 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2">
              <ShieldAlert size={16} color="#DC2626" />
              <Text className="text-xs font-semibold text-[#DC2626] flex-1">
                {errorMsg}
              </Text>
            </View>
          ) : null}

          <View className="mt-5 gap-2.5">
            <Pressable
              disabled={claiming}
              onPress={() => void handleClaim()}
              className="flex-row items-center justify-center gap-2 rounded-full bg-[#EF4444] py-4 active:opacity-85"
            >
              <Zap size={17} color="#FFFFFF" />
              <Text className="text-sm font-bold text-white">
                {claiming ? 'Claiming Gig...' : 'Accept Urgent Gig Now'}
              </Text>
            </Pressable>

            <Pressable
              onPress={dismissUrgentSos}
              className="items-center justify-center rounded-full bg-[#F1F5F9] py-3"
            >
              <Text className="text-xs font-bold text-[#475569]">
                Dismiss Alert
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
