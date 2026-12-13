import { useRouter } from 'expo-router';
import {
  Calendar,
  CheckCircle2,
  Clapperboard,
  IndianRupee,
  MapPin,
  Radio,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import {
  formatEventDate,
  formatINR,
  formatRelativeTime,
} from '@showwale/shared';
import { AppHeader } from '@/components/AppHeader';
import { PulsingDot, StageReveal } from '@/components/MusicMotion';
import { useShowWale } from '@/context/ShowWaleContext';

export default function ArtistGigRadarScreen() {
  const router = useRouter();
  const {
    profile,
    myPortfolio,
    sosAlerts,
    bookings,
    toggleAvailability,
    claimSosAlert,
  } = useShowWale();

  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [claimFeedback, setClaimFeedback] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);

  const isAvailable = myPortfolio?.is_available ?? true;

  const reelCount = useMemo(
    () =>
      (myPortfolio?.media_urls || []).filter((m) => m.type === 'video').length,
    [myPortfolio?.media_urls]
  );

  const openSosAlerts = useMemo(() => {
    const myCat = (myPortfolio?.category || '').toLowerCase();
    return [...sosAlerts]
      .filter((s) => s.status === 'open')
      .sort((a, b) => {
        const aMatch = a.required_category.toLowerCase() === myCat ? 1 : 0;
        const bMatch = b.required_category.toLowerCase() === myCat ? 1 : 0;
        if (aMatch !== bMatch) return bMatch - aMatch;
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      });
  }, [sosAlerts, myPortfolio?.category]);

  const upcomingGigs = useMemo(() => {
    return bookings.filter(
      (b) =>
        b.artist_id === profile?.id &&
        (b.status === 'confirmed' || b.status === 'pending')
    );
  }, [bookings, profile?.id]);

  const handleClaim = async (sosId: string) => {
    setClaimingId(sosId);
    setClaimFeedback(null);
    const result = await claimSosAlert(sosId);
    setClaimingId(null);

    if (result.success && result.manager_id) {
      setClaimFeedback({
        ok: true,
        msg: 'Urgent gig claimed & confirmed! Opening chat with the Event Manager...',
      });
      router.push(`/chat/${result.manager_id}`);
      return;
    }

    setClaimFeedback({
      ok: false,
      msg: result.error || 'Could not claim SOS alert.',
    });
  };

  return (
    <View className="flex-1 bg-[#F5F7FA]">
      <AppHeader
        title={myPortfolio?.stage_name || profile?.full_name || 'Artist Studio'}
        subtitle={`${myPortfolio?.category || 'Live Performer'} · ${profile?.city || 'Punjab'}`}
      />

      <ScrollView className="flex-1 px-4 pt-4">
        <View className="max-w-5xl w-full self-center pb-14">
          {/* Template 2 Style 2x2 Stats Overview Cards */}
          <StageReveal delayMs={25}>
            <View className="flex-row gap-3 mb-3">
              <View className="flex-1 rounded-3xl bg-white border border-[#E5EAF2] p-4 shadow-sm">
                <View className="h-9 w-9 rounded-xl bg-[#EEF4FF] items-center justify-center mb-2.5">
                  <Clapperboard size={17} color="#1B5EFF" />
                </View>
                <Text className="font-display text-xl font-extrabold text-[#0F172A]">
                  {reelCount} {reelCount === 1 ? 'Reel' : 'Reels'}
                </Text>
                <Text className="text-xs text-[#64748B] mt-0.5">
                  Shown to Event Managers
                </Text>
              </View>

              <View className="flex-1 rounded-3xl bg-white border border-[#E5EAF2] p-4 shadow-sm">
                <View className="h-9 w-9 rounded-xl bg-[#FEF2F2] items-center justify-center mb-2.5">
                  <Radio size={17} color="#EF4444" />
                </View>
                <Text className="font-display text-xl font-extrabold text-[#0F172A]">
                  {openSosAlerts.length} Live SOS
                </Text>
                <Text className="text-xs text-[#64748B] mt-0.5">
                  Standby urgent openings
                </Text>
              </View>
            </View>

            <View className="flex-row gap-3 mb-4">
              <View className="flex-1 rounded-3xl bg-white border border-[#E5EAF2] p-4 shadow-sm">
                <View className="h-9 w-9 rounded-xl bg-[#ECFDF5] items-center justify-center mb-2.5">
                  <Calendar size={17} color="#10B981" />
                </View>
                <Text className="font-display text-xl font-extrabold text-[#0F172A]">
                  {upcomingGigs.length} Gigs
                </Text>
                <Text className="text-xs text-[#64748B] mt-0.5">
                  Confirmed & pending
                </Text>
              </View>

              <View className="flex-1 rounded-3xl bg-white border border-[#E5EAF2] p-4 shadow-sm">
                <View className="h-9 w-9 rounded-xl bg-[#FFFBEB] items-center justify-center mb-2.5">
                  <IndianRupee size={17} color="#D97706" />
                </View>
                <Text className="font-display text-xl font-extrabold text-[#0F172A]">
                  {formatINR(myPortfolio?.base_charge ?? 40000)}
                </Text>
                <Text className="text-xs text-[#64748B] mt-0.5">
                  Current base package
                </Text>
              </View>
            </View>
          </StageReveal>

          <StageReveal delayMs={60}>
            <View className="rounded-3xl bg-white border border-[#E5EAF2] p-5 mb-5 shadow-sm">
              <View className="flex-row items-center justify-between mb-4">
                <View className="flex-1 pr-3">
                  <Text className="text-xs font-bold text-[#1B5EFF]">
                    Availability Controls
                  </Text>
                  <Text className="font-display text-lg font-extrabold text-[#0F172A]">
                    Manage Bookings
                  </Text>
                </View>

                <Pressable
                  onPress={() => router.push('/performer/portfolio')}
                  className="rounded-full bg-[#EEF4FF] border border-[#C7D7FE] px-3.5 py-2 active:opacity-80"
                >
                  <Text className="text-xs font-bold text-[#1B5EFF]">
                    Edit Portfolio & Reels
                  </Text>
                </Pressable>
              </View>

              <View className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3 flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-sm font-bold text-[#0F172A]">
                    Available for Bookings
                  </Text>
                  <Text className="text-xs text-[#64748B] mt-0.5">
                    Appear in Event Manager search & Reels feed
                  </Text>
                </View>
                <Switch
                  value={isAvailable}
                  onValueChange={(val) =>
                    void toggleAvailability('is_available', val)
                  }
                  trackColor={{ false: '#CBD5E1', true: '#1B5EFF' }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          </StageReveal>

          {claimFeedback && (
            <View
              className={`mb-4 rounded-2xl p-3.5 flex-row items-center gap-2 border ${
                claimFeedback.ok
                  ? 'bg-[#ECFDF5] border-[#A7F3D0]'
                  : 'bg-[#FEF2F2] border-[#FECACA]'
              }`}
            >
              {claimFeedback.ok ? (
                <CheckCircle2 size={16} color="#047857" />
              ) : (
                <ShieldAlert size={16} color="#DC2626" />
              )}
              <Text
                className={`text-xs font-bold flex-1 ${
                  claimFeedback.ok ? 'text-[#047857]' : 'text-[#DC2626]'
                }`}
              >
                {claimFeedback.msg}
              </Text>
            </View>
          )}

          <StageReveal delayMs={100}>
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center gap-2">
                <PulsingDot size={8} color="#EF4444" />
                <Text className="font-display text-base font-extrabold text-[#0F172A]">
                  Urgent SOS Radar ({openSosAlerts.length})
                </Text>
              </View>
              <View className="rounded-full bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-0.5">
                <Text className="text-[11px] font-bold text-[#DC2626]">
                  First-to-Claim
                </Text>
              </View>
            </View>

            {openSosAlerts.length === 0 ? (
              <View className="rounded-3xl border border-dashed border-[#CBD5E1] bg-white p-7 items-center mb-6">
                <Sparkles size={24} color="#1B5EFF" />
                <Text className="font-display text-sm font-extrabold text-[#0F172A] mt-3">
                  All SOS broadcasts covered right now
                </Text>
                <Text className="text-xs text-[#64748B] text-center mt-1 leading-5">
                  All artists receive urgent SOS broadcast alerts by default across
                  Punjab.
                </Text>
              </View>
            ) : (
              openSosAlerts.map((alert) => {
                const isCategoryMatch =
                  alert.required_category.toLowerCase() ===
                  (myPortfolio?.category || '').toLowerCase();
                const isClaiming = claimingId === alert.id;

                return (
                  <View
                    key={alert.id}
                    className="rounded-3xl bg-white border-[1.5px] border-[#FCA5A5] p-5 mb-4 shadow-sm"
                  >
                    <View className="flex-row items-center justify-between gap-2 mb-2.5">
                      <View className="flex-row items-center gap-2 flex-wrap">
                        <View className="flex-row items-center gap-1.5 bg-[#EF4444] px-2.5 py-1 rounded-full">
                          <Radio size={10} color="#FFFFFF" />
                          <Text className="text-[11px] font-bold text-white">
                            SOS · {alert.required_category}
                          </Text>
                        </View>
                        {isCategoryMatch && (
                          <View className="bg-[#EEF4FF] border border-[#C7D7FE] px-2.5 py-1 rounded-full">
                            <Text className="text-[11px] font-bold text-[#1B5EFF]">
                              Exact Match
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text className="font-display text-xl font-extrabold text-[#0F172A]">
                        {formatINR(alert.offered_price)}
                      </Text>
                    </View>

                    <Text className="font-display text-lg font-extrabold text-[#0F172A]">
                      {alert.event_type} in {alert.city}
                    </Text>

                    <View className="flex-row items-center gap-1.5 mt-1.5">
                      <MapPin size={13} color="#EF4444" />
                      <Text className="text-xs font-medium text-[#475569] flex-1">
                        {alert.venue_address}
                      </Text>
                    </View>

                    <Text className="text-[11px] text-[#64748B] mt-1.5">
                      Broadcast {formatRelativeTime(alert.created_at)} ·{' '}
                      {alert.manager?.full_name || 'Punjab Event Coordinator'}
                    </Text>

                    {alert.notes ? (
                      <Text className="mt-3 text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-3 leading-5">
                        {alert.notes}
                      </Text>
                    ) : null}

                    <Pressable
                      disabled={isClaiming}
                      onPress={() => void handleClaim(alert.id)}
                      className="mt-4 flex-row items-center justify-center gap-2 rounded-full bg-[#EF4444] py-3.5 active:opacity-90"
                    >
                      <Zap size={16} color="#FFFFFF" fill="#FFFFFF" />
                      <Text className="text-xs font-bold text-white">
                        {isClaiming
                          ? 'Claiming Gig...'
                          : 'Accept Urgent Gig (1-Tap)'}
                      </Text>
                    </Pressable>
                  </View>
                );
              })
            )}
          </StageReveal>

          <StageReveal delayMs={140}>
            <View className="flex-row items-center justify-between mt-2 mb-3">
              <Text className="font-display text-base font-extrabold text-[#0F172A]">
                Upcoming Schedule ({upcomingGigs.length})
              </Text>
              <Pressable onPress={() => router.push('/performer/bookings')}>
                <Text className="text-xs font-bold text-[#1B5EFF]">
                  Manage All →
                </Text>
              </Pressable>
            </View>

            {upcomingGigs.length === 0 ? (
              <View className="rounded-3xl border border-[#E5EAF2] bg-white p-6 items-center">
                <Text className="text-xs font-medium text-[#64748B] text-center">
                  No upcoming bookings yet. Upload fresh stage Reels in your
                  Portfolio to attract planners.
                </Text>
              </View>
            ) : (
              upcomingGigs.slice(0, 3).map((gig) => (
                <Pressable
                  key={gig.id}
                  onPress={() => router.push('/performer/bookings')}
                  className="rounded-2xl bg-white border border-[#E5EAF2] p-4 mb-2.5 flex-row items-center justify-between active:opacity-85 shadow-sm"
                >
                  <View className="flex-1 pr-3">
                    <Text className="font-display text-sm font-extrabold text-[#0F172A]">
                      {gig.event_type} · {gig.city}
                    </Text>
                    <View className="flex-row items-center gap-1.5 mt-1">
                      <Calendar size={12} color="#1B5EFF" />
                      <Text className="text-xs text-[#64748B]">
                        {formatEventDate(gig.event_date)}
                      </Text>
                    </View>
                  </View>
                  <View className="items-end">
                    <Text className="text-sm font-extrabold text-[#1B5EFF]">
                      {formatINR(gig.agreed_price)}
                    </Text>
                    <Text
                      className={`text-[10px] font-bold uppercase mt-0.5 ${
                        gig.status === 'confirmed'
                          ? 'text-[#047857]'
                          : 'text-[#D97706]'
                      }`}
                    >
                      {gig.status}
                    </Text>
                  </View>
                </Pressable>
              ))
            )}
          </StageReveal>
        </View>
      </ScrollView>
    </View>
  );
}
