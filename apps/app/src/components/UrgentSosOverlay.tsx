import { useRouter } from 'expo-router';
import { MapPin, Radio, ShieldAlert, X, Zap } from 'lucide-react-native';
import React, { useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { formatINR } from '@showwale/shared';
import { GlassPressable } from '@/components/glass';
import { AppAudioBars } from '@/components/MusicMotion';
import { useShowWale } from '@/context/ShowWaleContext';
import { useCoversApp } from '@/lib/calls/covering';
import { dropShadow } from '@/theme/glass';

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

  const visible = profile?.role === 'artist' && incomingUrgentSos?.status === 'open';
  useCoversApp(visible);
  if (!visible || !incomingUrgentSos) return null;

  const handleClaim = async () => {
    setClaiming(true);
    setErrorMsg(null);
    const result = await claimSosAlert(incomingUrgentSos.id);
    setClaiming(false);

    if (result.success && result.manager_id) {
      router.push(`/chat/${result.manager_id}`);
      return;
    }

    setErrorMsg(result.error || 'Another artist just claimed this show.');
  };

  return (
    <Modal visible transparent animationType="fade">
      <View className="flex-1 bg-stone-950/60 items-center justify-center p-5">
        <View
          className="w-full max-w-md rounded-3xl bg-white/90 border border-[#FFD3BF] p-6"
          style={dropShadow({
            shadowColor: '#F04E14',
            shadowOpacity: 0.28,
            shadowRadius: 28,
            shadowOffset: { width: 0, height: 14 },
          })}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5 bg-[#F04E14] px-3 py-1 rounded-full">
              <Radio size={12} color="#FFFFFF" />
              <Text className="text-[11px] font-bold text-white">
                Urgent SOS Broadcast
              </Text>
            </View>
            <GlassPressable
              onPress={dismissUrgentSos}
              className="h-8 w-8 rounded-full bg-[#F7F1F3] items-center justify-center"
            >
              <X size={16} color="#1C1418" />
            </GlassPressable>
          </View>

          <View className="mt-4 flex-row items-center justify-between gap-2">
            <Text className="font-display text-2xl font-extrabold text-[#1C1418] flex-1">
              {incomingUrgentSos.required_category} needed in{' '}
              {incomingUrgentSos.city}
            </Text>
            <AppAudioBars bars={5} height={22} color="#F04E14" />
          </View>

          <View className="mt-4 rounded-2xl bg-[#FFF3EC] border border-[#FFD3BF] p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-xs font-bold text-[#C2390A]">
                Guaranteed Payout
              </Text>
              <Text className="font-display text-2xl font-extrabold text-[#1C1418]">
                {formatINR(incomingUrgentSos.offered_price)}
              </Text>
            </View>

            <View className="flex-row items-center gap-1.5 mt-3">
              <MapPin size={14} color="#C2390A" />
              <Text className="text-sm font-semibold text-[#1C1418] flex-1">
                {incomingUrgentSos.venue_address}, {incomingUrgentSos.city}
              </Text>
            </View>

            {incomingUrgentSos.notes ? (
              <Text className="mt-2 text-xs text-[#594E54] leading-5">
                {incomingUrgentSos.notes}
              </Text>
            ) : null}
          </View>

          {errorMsg ? (
            <View className="mt-3 flex-row items-center gap-2 rounded-2xl bg-[#FFF3EC] border border-[#FFD3BF] px-3 py-2">
              <ShieldAlert size={16} color="#C2390A" />
              <Text className="text-xs font-semibold text-[#C2390A] flex-1">
                {errorMsg}
              </Text>
            </View>
          ) : null}

          <View className="mt-5 gap-2.5">
            <GlassPressable
              disabled={claiming}
              onPress={() => void handleClaim()}
              className="flex-row items-center justify-center gap-2 rounded-full bg-[#F04E14] py-4 active:opacity-85"
            >
              <Zap size={17} color="#FFFFFF" />
              <Text className="text-sm font-bold text-white">
                {claiming ? 'Claiming Show...' : 'Accept Urgent Show Now'}
              </Text>
            </GlassPressable>

            <GlassPressable
              onPress={dismissUrgentSos}
              className="items-center justify-center rounded-full bg-[#F7F1F3] py-3"
            >
              <Text className="text-xs font-bold text-[#594E54]">
                Dismiss Alert
              </Text>
            </GlassPressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
