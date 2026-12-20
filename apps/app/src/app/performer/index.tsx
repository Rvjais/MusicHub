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
import { ProfileCompletenessMeter } from '@/components/ProfileCompletenessMeter';
import { useShowWale } from '@/context/ShowWaleContext';
import { CONTENT_MAX_WIDTH, palette, useResponsive } from '@/theme/glass';

const glassCard = {
  shadowColor: '#2D2428',
  shadowOpacity: 0.08,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 8 },
  elevation: 3,
} as const;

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

  const { isDesktop } = useResponsive();
  const isAvailable = myPortfolio?.is_available ?? true;
  const statWidth = isDesktop ? '23.5%' : '48.5%';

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
    <View className="flex-1">
      <AppHeader
        title={myPortfolio?.stage_name || profile?.full_name || 'Artist Studio'}
        subtitle={`${myPortfolio?.category || 'Live Performer'} · ${profile?.city || 'Punjab'}`}
      />

      <ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 16 }}>
        <View
          className="w-full self-center pt-4 pb-16"
          style={{ maxWidth: CONTENT_MAX_WIDTH }}
        >
          {/* Stats overview — responsive 2/4-up grid */}
          <StageReveal delayMs={25}>
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                marginBottom: 16,
              }}
            >
              <View style={{ width: statWidth, marginBottom: 12 }} className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-4">
                <View className="h-9 w-9 rounded-xl bg-[#FFF0F3] dark:bg-[#E11D48]/20 items-center justify-center mb-2.5">
                  <Clapperboard size={17} color={palette.brandStrong} />
                </View>
                <Text className="font-display text-xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                  {reelCount} {reelCount === 1 ? 'Reel' : 'Reels'}
                </Text>
                <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                  Shown to Event Managers
                </Text>
              </View>

              <View style={{ width: statWidth, marginBottom: 12 }} className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-4">
                <View className="h-9 w-9 rounded-xl bg-[#FFF3EC] dark:bg-[#F04E14]/15 items-center justify-center mb-2.5">
                  <Radio size={17} color={palette.sos} />
                </View>
                <Text className="font-display text-xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                  {openSosAlerts.length} Live SOS
                </Text>
                <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                  Standby urgent openings
                </Text>
              </View>

              <View style={{ width: statWidth, marginBottom: 12 }} className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-4">
                <View className="h-9 w-9 rounded-xl bg-[#ECFDF5] dark:bg-[#10B981]/15 items-center justify-center mb-2.5">
                  <Calendar size={17} color={palette.success} />
                </View>
                <Text className="font-display text-xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                  {upcomingGigs.length} Gigs
                </Text>
                <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                  Confirmed & pending
                </Text>
              </View>

              <View style={{ width: statWidth, marginBottom: 12 }} className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-4">
                <View className="h-9 w-9 rounded-xl bg-[#FFF8E1] dark:bg-[#FCB404]/15 items-center justify-center mb-2.5">
                  <IndianRupee size={17} color="#A66200" />
                </View>
                <Text className="font-display text-xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                  {formatINR(myPortfolio?.base_charge ?? 40000)}
                </Text>
                <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                  Current base package
                </Text>
              </View>
            </View>
          </StageReveal>

          <StageReveal delayMs={45}>
            <ProfileCompletenessMeter
              profile={profile ?? null}
              portfolio={myPortfolio ?? null}
            />
          </StageReveal>

          <StageReveal delayMs={60}>
            <View className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-5 mb-5" style={glassCard}>
              <View className="flex-row items-center justify-between mb-4">
                <View className="flex-1 pr-3">
                  <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                    Availability Controls
                  </Text>
                  <Text className="font-display text-lg font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                    Manage Bookings
                  </Text>
                </View>

                <Pressable
                  onPress={() => router.push('/performer/portfolio')}
                  className="rounded-full bg-[#FFF0F3] dark:bg-[#E11D48]/20 border border-[#FFC9D3] dark:border-[#E11D48]/40 px-3.5 py-2 active:opacity-80"
                >
                  <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                    Edit Portfolio & Reels
                  </Text>
                </Pressable>
              </View>

              <View className="rounded-2xl bg-white/60 dark:bg-white/[0.07] border border-white/50 dark:border-white/10 px-4 py-3 flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-sm font-bold text-[#1C1418] dark:text-[#F7F1F3]">
                    Available for Bookings
                  </Text>
                  <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                    Appear in Event Manager search & Reels feed
                  </Text>
                </View>
                <Switch
                  value={isAvailable}
                  onValueChange={(val) =>
                    void toggleAvailability('is_available', val)
                  }
                  trackColor={{ false: '#DACFD4', true: '#E11D48' }}
                  thumbColor="#FFFFFF"
                  // react-native-web only: its default "on" thumb is teal
                  {...({ activeThumbColor: '#FFFFFF' } as object)}
                />
              </View>
            </View>
          </StageReveal>

          {claimFeedback && (
            <View
              className={`mb-4 rounded-2xl p-3.5 flex-row items-center gap-2 border ${
                claimFeedback.ok
                  ? 'bg-[#ECFDF5] dark:bg-[#10B981]/15 border-[#A7F3D0] dark:border-[#10B981]/40'
                  : 'bg-[#FFF3EC] dark:bg-[#F04E14]/15 border-[#FFD3BF] dark:border-[#F04E14]/40'
              }`}
            >
              {claimFeedback.ok ? (
                <CheckCircle2 size={16} color="#047857" />
              ) : (
                <ShieldAlert size={16} color="#C2390A" />
              )}
              <Text
                className={`text-xs font-bold flex-1 ${
                  claimFeedback.ok ? 'text-[#047857] dark:text-[#6EE7B7]' : 'text-[#C2390A] dark:text-[#FFAE8C]'
                }`}
              >
                {claimFeedback.msg}
              </Text>
            </View>
          )}

          <StageReveal delayMs={100}>
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center gap-2">
                <PulsingDot size={8} color="#F04E14" />
                <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                  Urgent SOS Radar ({openSosAlerts.length})
                </Text>
              </View>
              <View className="rounded-full bg-[#FFF3EC] dark:bg-[#F04E14]/15 border border-[#FFD3BF] dark:border-[#F04E14]/40 px-2.5 py-0.5">
                <Text className="text-[11px] font-bold text-[#C2390A] dark:text-[#FFAE8C]">
                  First-to-Claim
                </Text>
              </View>
            </View>

            {openSosAlerts.length === 0 ? (
              <View className="rounded-3xl border border-dashed border-[#DACFD4] dark:border-white/15 bg-white/70 dark:bg-white/[0.08] p-7 items-center mb-6" style={glassCard}>
                <Sparkles size={24} color={palette.brandStrong} />
                <Text className="font-display text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3] mt-3">
                  All SOS broadcasts covered right now
                </Text>
                <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] text-center mt-1 leading-5">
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
                    className="rounded-3xl bg-white/85 dark:bg-[#241B1F]/90 border-[1.5px] border-[#FFAE8C] dark:border-[#F04E14]/50 p-5 mb-4"
                    style={{
                      shadowColor: palette.sos,
                      shadowOpacity: 0.18,
                      shadowRadius: 18,
                      shadowOffset: { width: 0, height: 9 },
                      elevation: 4,
                    }}
                  >
                    <View className="flex-row items-center justify-between gap-2 mb-2.5">
                      <View className="flex-row items-center gap-2 flex-wrap">
                        <View className="flex-row items-center gap-1.5 bg-[#F04E14] px-2.5 py-1 rounded-full">
                          <Radio size={10} color="#FFFFFF" />
                          <Text className="text-[11px] font-bold text-white">
                            SOS · {alert.required_category}
                          </Text>
                        </View>
                        {isCategoryMatch && (
                          <View className="bg-[#FFF0F3] dark:bg-[#E11D48]/20 border border-[#FFC9D3] dark:border-[#E11D48]/40 px-2.5 py-1 rounded-full">
                            <Text className="text-[11px] font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                              Exact Match
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text className="font-display text-xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                        {formatINR(alert.offered_price)}
                      </Text>
                    </View>

                    <Text className="font-display text-lg font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                      {alert.event_type} in {alert.city}
                    </Text>

                    <View className="flex-row items-center gap-1.5 mt-1.5">
                      <MapPin size={13} color="#F04E14" />
                      <Text className="text-xs font-medium text-[#594E54] dark:text-[#DACFD4] flex-1">
                        {alert.venue_address}
                      </Text>
                    </View>

                    <Text className="text-[11px] text-[#786C72] dark:text-[#A89BA1] mt-1.5">
                      Broadcast {formatRelativeTime(alert.created_at)} ·{' '}
                      {alert.manager?.full_name || 'Punjab Event Coordinator'}
                    </Text>

                    {alert.notes ? (
                      <Text className="mt-3 text-xs text-[#594E54] dark:text-[#DACFD4] bg-white/60 dark:bg-white/[0.07] border border-white/50 dark:border-white/10 rounded-2xl p-3 leading-5">
                        {alert.notes}
                      </Text>
                    ) : null}

                    <Pressable
                      disabled={isClaiming}
                      onPress={() => void handleClaim(alert.id)}
                      className="mt-4 flex-row items-center justify-center gap-2 rounded-full bg-[#F04E14] py-3.5 active:opacity-90"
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
              <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                Upcoming Schedule ({upcomingGigs.length})
              </Text>
              <Pressable onPress={() => router.push('/performer/bookings')}>
                <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                  Manage All →
                </Text>
              </Pressable>
            </View>

            {upcomingGigs.length === 0 ? (
              <View className="rounded-3xl border border-white/60 dark:border-white/10 bg-white/80 dark:bg-[#241B1F]/80 p-6 items-center" style={glassCard}>
                <Text className="text-xs font-medium text-[#786C72] dark:text-[#A89BA1] text-center">
                  No upcoming bookings yet. Upload fresh stage Reels in your
                  Portfolio to attract planners.
                </Text>
              </View>
            ) : (
              upcomingGigs.slice(0, 3).map((gig) => (
                <Pressable
                  key={gig.id}
                  onPress={() => router.push('/performer/bookings')}
                  className="rounded-2xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-4 mb-2.5 flex-row items-center justify-between active:opacity-85"
                  style={glassCard}
                >
                  <View className="flex-1 pr-3">
                    <Text className="font-display text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                      {gig.event_type} · {gig.city}
                    </Text>
                    <View className="flex-row items-center gap-1.5 mt-1">
                      <Calendar size={12} color="#E11D48" />
                      <Text className="text-xs text-[#786C72] dark:text-[#A89BA1]">
                        {formatEventDate(gig.event_date)}
                      </Text>
                    </View>
                  </View>
                  <View className="items-end">
                    <Text className="text-sm font-extrabold text-[#E11D48] dark:text-[#FF8FA5]">
                      {formatINR(gig.agreed_price)}
                    </Text>
                    <Text
                      className={`text-[10px] font-bold uppercase mt-0.5 ${
                        gig.status === 'confirmed'
                          ? 'text-[#047857] dark:text-[#6EE7B7]'
                          : 'text-[#A66200] dark:text-[#FFD45E]'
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
