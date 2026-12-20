import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  CheckCircle2,
  Clock,
  MapPin,
  MessageSquare,
  Radio,
  ShieldAlert,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ARTIST_CATEGORIES,
  EVENT_TYPES,
  PUNJAB_CITIES,
  formatINR,
  formatRelativeTime,
} from '@showwale/shared';
import { AppAudioBars, PulsingDot } from '@/components/MusicMotion';
import { useShowWale } from '@/context/ShowWaleContext';
import { CONTENT_MAX_WIDTH } from '@/theme/glass';

const glassCard = {
  shadowColor: '#2D2428',
  shadowOpacity: 0.08,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 8 },
  elevation: 3,
} as const;

function SosBroadcastForm({
  initialCategory,
  initialCity,
  initialVenue,
  initialEventType,
  initialPrice,
  matchingStandbyCount,
  onCategoryChange,
}: {
  initialCategory: string;
  initialCity: string;
  initialVenue: string;
  initialEventType: string;
  initialPrice: string;
  matchingStandbyCount: number;
  onCategoryChange: (cat: string) => void;
}) {
  const { createSosAlert } = useShowWale();

  const [category, setCategory] = useState<string>(initialCategory);
  const [city, setCity] = useState<string>(initialCity);
  const [venueAddress, setVenueAddress] = useState<string>(initialVenue);
  const [eventType, setEventType] = useState<string>(initialEventType);
  const [offeredPrice, setOfferedPrice] = useState<string>(initialPrice);
  const [notes, setNotes] = useState<string>(
    'Tonight, Urgent — Sound rig ready at main stage!'
  );
  const [submitting, setSubmitting] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const handleBroadcast = async () => {
    setStatusBanner(null);
    const priceNum = Number(offeredPrice.replace(/[^0-9.]/g, ''));
    if (!venueAddress.trim()) {
      setStatusBanner({
        type: 'err',
        text: 'Please enter the Punjab venue / resort address.',
      });
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setStatusBanner({
        type: 'err',
        text: 'Enter a valid urgent payout offer in INR.',
      });
      return;
    }

    setSubmitting(true);
    const res = await createSosAlert({
      requiredCategory: category,
      city,
      venueAddress: venueAddress.trim(),
      eventType,
      offeredPrice: priceNum,
      notes: notes.trim(),
    });
    setSubmitting(false);

    if (res.error) {
      setStatusBanner({ type: 'err', text: res.error });
    } else {
      setVenueAddress('');
      setStatusBanner({
        type: 'ok',
        text:
          res.pushSummary ||
          'Emergency SOS Alert is LIVE! First qualified artist to accept claims the gig.',
      });
    }
  };

  return (
    <View>
      <View className="rounded-3xl bg-[#FFF3EC] dark:bg-[#F04E14]/15 border border-[#FFD3BF] dark:border-[#F04E14]/40 p-4 mb-4 flex-row items-center gap-3">
        <View className="h-10 w-10 rounded-2xl bg-[#F04E14] items-center justify-center">
          <Radio size={18} color="#FFFFFF" />
        </View>
        <View className="flex-1">
          <Text className="font-display text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
            Artist No-Show?
          </Text>
          <Text className="text-xs text-[#7A2607] dark:text-[#FFD3BF] mt-0.5">
            Blast an instant SOS alert to standby Punjab performers nearby.
          </Text>
        </View>
      </View>

      <View className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-5 mb-5" style={glassCard}>
        <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3] mb-4">
          Live SOS Dispatch
        </Text>

        <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1.5">
          Event Type
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-3"
        >
          <View className="flex-row gap-1.5">
            {EVENT_TYPES.map((ev) => (
              <Pressable
                key={ev}
                onPress={() => setEventType(ev)}
                className={`rounded-full px-3.5 py-2 border ${
                  eventType === ev
                    ? 'bg-[#E11D48] border-[#E11D48]'
                    : 'bg-white/60 dark:bg-white/[0.07] border-white/50 dark:border-white/10'
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    eventType === ev ? 'text-white' : 'text-[#594E54] dark:text-[#DACFD4]'
                  }`}
                >
                  {ev}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1.5">
          Required Category
        </Text>
        <View className="flex-row flex-wrap gap-1.5 mb-3">
          {ARTIST_CATEGORIES.map((cat) => (
            <Pressable
              key={cat}
              onPress={() => {
                setCategory(cat);
                onCategoryChange(cat);
              }}
              className={`rounded-full px-3 py-1.5 border ${
                category === cat
                  ? 'bg-[#F04E14] border-[#F04E14]'
                  : 'bg-white/60 dark:bg-white/[0.07] border-white/50 dark:border-white/10'
              }`}
            >
              <Text
                className={`text-xs font-bold ${
                  category === cat ? 'text-white' : 'text-[#594E54] dark:text-[#DACFD4]'
                }`}
              >
                {cat}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1.5">
          Punjab City
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-3"
        >
          <View className="flex-row gap-1.5">
            {PUNJAB_CITIES.slice(0, 7).map((c) => (
              <Pressable
                key={c}
                onPress={() => setCity(c)}
                className={`rounded-full px-3 py-1.5 border ${
                  city === c
                    ? 'bg-[#E11D48] border-[#E11D48]'
                    : 'bg-white/60 dark:bg-white/[0.07] border-white/50 dark:border-white/10'
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    city === c ? 'text-white' : 'text-[#594E54] dark:text-[#DACFD4]'
                  }`}
                >
                  {c}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1">
          Venue Address
        </Text>
        <TextInput
          value={venueAddress}
          onChangeText={setVenueAddress}
          placeholder="Grand Heritage Palace, Ludhiana / Jalandhar"
          placeholderTextColor="#A89BA1"
          className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-3.5 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3] mb-3"
        />

        <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1">
          Urgent Offer (₹ INR)
        </Text>
        <TextInput
          value={offeredPrice}
          onChangeText={setOfferedPrice}
          keyboardType="numeric"
          placeholder="55000"
          placeholderTextColor="#A89BA1"
          className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-3.5 py-3 text-sm font-extrabold text-[#E11D48] dark:text-[#FF8FA5] mb-3"
        />

        <Text className="text-xs font-bold text-[#594E54] dark:text-[#DACFD4] mb-1">
          Stage & Sound Notes
        </Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          multiline
          placeholder="Tonight, 7:30 PM (Urgent)"
          placeholderTextColor="#A89BA1"
          className="rounded-2xl border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-3.5 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3] mb-4"
        />

        <View className="rounded-2xl bg-[#FFF0F3] dark:bg-[#E11D48]/20 border border-[#FFC9D3] dark:border-[#E11D48]/40 px-3.5 py-3 mb-4 flex-row items-center justify-between gap-2.5">
          <View className="flex-1">
            <Text className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]">
              {matchingStandbyCount} standby {category}s online now
            </Text>
            <Text className="text-[11px] font-semibold text-[#E11D48] dark:text-[#FF8FA5] mt-0.5">
              Atomic First-to-Claim lock active
            </Text>
          </View>
          <AppAudioBars bars={5} height={18} color="#F04E14" />
        </View>

        {statusBanner && (
          <View
            className={`mb-4 rounded-2xl p-3 flex-row items-start gap-2 border ${
              statusBanner.type === 'ok'
                ? 'bg-[#ECFDF5] dark:bg-[#10B981]/15 border-[#A7F3D0] dark:border-[#10B981]/40'
                : 'bg-[#FFF3EC] dark:bg-[#F04E14]/15 border-[#FFD3BF] dark:border-[#F04E14]/40'
            }`}
          >
            {statusBanner.type === 'ok' ? (
              <CheckCircle2 size={16} color="#047857" />
            ) : (
              <ShieldAlert size={16} color="#C2390A" />
            )}
            <Text
              className={`text-xs font-semibold flex-1 leading-5 ${
                statusBanner.type === 'ok' ? 'text-[#047857] dark:text-[#6EE7B7]' : 'text-[#C2390A] dark:text-[#FFAE8C]'
              }`}
            >
              {statusBanner.text}
            </Text>
          </View>
        )}

        <Pressable
          disabled={submitting}
          onPress={() => void handleBroadcast()}
          className="rounded-full bg-[#F04E14] py-4 flex-row items-center justify-center gap-2 active:opacity-85"
        >
          <Radio size={16} color="#FFFFFF" />
          <Text className="text-xs font-bold text-white">
            {submitting ? 'Broadcasting SOS...' : 'Trigger SOS Broadcast'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function ManagerSosScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    category?: string;
    city?: string;
    venue?: string;
    eventType?: string;
    price?: string;
  }>();

  const { profile, artists, sosAlerts, expireSosAlert } = useShowWale();
  const [selectedCategory, setSelectedCategory] = useState(
    params.category || 'DJ'
  );

  const matchingStandbyCount = useMemo(() => {
    return artists.filter(
      (a) => a.category.toLowerCase() === selectedCategory.toLowerCase()
    ).length;
  }, [artists, selectedCategory]);

  const myAlerts = useMemo(() => {
    return sosAlerts.filter((s) => !profile || s.manager_id === profile.id);
  }, [sosAlerts, profile]);

  const formKey = `${params.category ?? ''}-${params.city ?? ''}-${params.venue ?? ''}-${params.price ?? ''}`;

  return (
    <SafeAreaView className="flex-1" edges={['top']}>
      <View className="bg-white/70 dark:bg-white/[0.08] px-4 py-3.5 border-b border-[#EEE5E8] dark:border-white/10">
        <View
          className="w-full self-center flex-row items-center justify-between"
          style={{ maxWidth: CONTENT_MAX_WIDTH }}
        >
          <View className="flex-row items-center gap-2.5">
            <View className="h-9 w-9 rounded-xl bg-[#F04E14] items-center justify-center">
              <Radio size={16} color="#FFFFFF" />
            </View>
            <View>
              <Text className="font-display text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                SOS Dispatch Board
              </Text>
              <Text className="text-[11px] font-semibold text-[#C2390A] dark:text-[#FFAE8C]">
                Emergency Stage Rescue
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-1.5 rounded-full bg-[#FFF3EC] dark:bg-[#F04E14]/15 border border-[#FFD3BF] dark:border-[#F04E14]/40 px-3 py-1">
            <PulsingDot size={7} color="#F04E14" />
            <Text className="text-[11px] font-bold text-[#C2390A] dark:text-[#FFAE8C]">Live</Text>
          </View>
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 16 }}>
        <View
          className="w-full self-center pt-4 pb-16"
          style={{ maxWidth: CONTENT_MAX_WIDTH }}
        >
          <SosBroadcastForm
            key={formKey}
            initialCategory={params.category || 'DJ'}
            initialCity={params.city || profile?.city || 'Ludhiana'}
            initialVenue={params.venue || ''}
            initialEventType={params.eventType || 'Sangeet'}
            initialPrice={params.price || '55000'}
            matchingStandbyCount={matchingStandbyCount}
            onCategoryChange={setSelectedCategory}
          />

          <Text className="text-xs font-bold text-[#786C72] dark:text-[#A89BA1] mb-3">
            Recent Responses ({myAlerts.length})
          </Text>

          {myAlerts.length === 0 ? (
            <View className="rounded-3xl border border-dashed border-[#DACFD4] dark:border-white/15 bg-white/70 dark:bg-white/[0.08] p-8 items-center" style={glassCard}>
              <Text className="text-xs font-medium text-[#786C72] dark:text-[#A89BA1]">
                No SOS broadcasts sent yet.
              </Text>
            </View>
          ) : (
            myAlerts.map((alert) => {
              const isOpen = alert.status === 'open';
              const isClaimed = alert.status === 'claimed';
              return (
                <View
                  key={alert.id}
                  style={glassCard}
                  className={`rounded-3xl border p-4 mb-3 bg-white/80 dark:bg-[#241B1F]/80 ${
                    isOpen
                      ? 'border-[#FFAE8C] dark:border-[#F04E14]/50'
                      : isClaimed
                        ? 'border-[#FFC9D3] dark:border-[#E11D48]/40'
                        : 'border-white/60 dark:border-white/10'
                  }`}
                >
                  <View className="flex-row items-center justify-between mb-2">
                    <View className="flex-row items-center gap-2">
                      <View
                        className={`px-2.5 py-0.5 rounded-full ${
                          isOpen
                            ? 'bg-[#F04E14]'
                            : isClaimed
                              ? 'bg-[#E11D48]'
                              : 'bg-[#ECE3E6] dark:bg-white/10'
                        }`}
                      >
                        <Text
                          className={`text-[10px] font-bold capitalize ${
                            isOpen || isClaimed
                              ? 'text-white'
                              : 'text-[#786C72] dark:text-[#A89BA1]'
                          }`}
                        >
                          {isClaimed ? 'Claimed' : alert.status}
                        </Text>
                      </View>
                      <Text className="font-display text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                        {alert.required_category} · {alert.city}
                      </Text>
                    </View>
                    <Text className="font-display text-base font-extrabold text-[#E11D48] dark:text-[#FF8FA5]">
                      {formatINR(alert.offered_price)}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-1.5 mb-1">
                    <MapPin size={13} color="#E11D48" />
                    <Text className="text-xs font-medium text-[#1C1418] dark:text-[#F7F1F3] flex-1">
                      {alert.venue_address}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-1.5 mb-2">
                    <Clock size={12} color="#786C72" />
                    <Text className="text-[11px] text-[#786C72] dark:text-[#A89BA1]">
                      {alert.event_type} · {formatRelativeTime(alert.created_at)}
                    </Text>
                  </View>

                  <View className="flex-row items-center justify-between pt-2.5 border-t border-[#EEE5E8] dark:border-white/10">
                    {isClaimed && alert.claimed_by ? (
                      <>
                        <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5] flex-1">
                          {alert.claimed_portfolio?.stage_name ||
                            alert.claimed_artist?.full_name ||
                            'Standby Artist'}{' '}
                          claimed
                        </Text>
                        <Pressable
                          onPress={() =>
                            router.push(`/chat/${alert.claimed_by}`)
                          }
                          className="flex-row items-center gap-1.5 rounded-full bg-[#E11D48] px-4 py-2"
                        >
                          <MessageSquare size={12} color="#FFFFFF" />
                          <Text className="text-xs font-bold text-white">
                            Open Chat
                          </Text>
                        </Pressable>
                      </>
                    ) : isOpen ? (
                      <>
                        <Text className="text-xs font-semibold text-[#C2390A] dark:text-[#FFAE8C] flex-1">
                          Waiting for artist response...
                        </Text>
                        <Pressable
                          onPress={() => void expireSosAlert(alert.id)}
                          className="rounded-full bg-[#F7F1F3] dark:bg-white/10 px-3.5 py-1.5"
                        >
                          <Text className="text-[11px] font-bold text-[#594E54] dark:text-[#DACFD4]">
                            Close
                          </Text>
                        </Pressable>
                      </>
                    ) : (
                      <Text className="text-[11px] text-[#A89BA1] dark:text-[#786C72]">
                        Closed / Expired
                      </Text>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
