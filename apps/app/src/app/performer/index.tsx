import { useRouter } from 'expo-router';
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clapperboard,
  IndianRupee,
  MapPin,
  Radio,
  ShieldAlert,
  Sparkles,
  UsersRound,
  Zap,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  formatEventDate,
  formatEventTime,
  formatINR,
  toDayKey,
} from '@showwale/shared';
import { GlassPressable, GlassSwitch } from '@/components/glass';
import { AppHeader } from '@/components/AppHeader';
import { BookingCard } from '@/components/BookingCard';
import { FormScrollView } from '@/components/keyboard';
import { PulsingDot, StageReveal } from '@/components/MusicMotion';
import { ProfileCompletenessMeter } from '@/components/ProfileCompletenessMeter';
import { useShowWale } from '@/context/ShowWaleContext';
import { dropShadow, CONTENT_MAX_WIDTH, palette, useResponsive, useTabBarSpace } from '@/theme/glass';
import { timeAgo, tr } from '@/lib/i18n';

const glassCard = dropShadow({
  shadowColor: '#2D2428',
  shadowOpacity: 0.08,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 8 },
});

function whenLabel(eventDate: string): string {
  const midnight = (day: string) => new Date(`${day}T00:00:00`).getTime();
  const days = Math.round(
    (midnight(toDayKey(new Date(eventDate))) - midnight(toDayKey(new Date()))) / 86400000
  );
  if (days <= 0) return tr('Today');
  return days === 1 ? tr('Tomorrow') : tr('In {0} days', days);
}

export default function ArtistShowRadarScreen() {
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const {
    profile,
    myPortfolio,
    sosAlerts,
    bookings,
    toggleAvailability,
    claimSosAlert,
    updateBookingStatus,
    makePriceOffer,
  } = useShowWale();

  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [claimFeedback, setClaimFeedback] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);

  const { isDesktop } = useResponsive();
  const isAvailable = myPortfolio?.is_available ?? true;
  const showsReels = myPortfolio?.show_reels !== false;
  const [switchError, setSwitchError] = useState<string | null>(null);
  const flip = async (field: 'is_available' | 'show_reels', value: boolean) => {
    setSwitchError(null);
    const { error } = await toggleAvailability(field, value);
    if (error) setSwitchError(tr("That didn't work. Please try again."));
  };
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

  const { upcomingShows, nextShow, requests } = useMemo(() => {
    // A show that started a few hours ago is still going on.
    const since = new Date().getTime() - 6 * 60 * 60 * 1000;
    const coming = bookings
      .filter(
        (b) =>
          b.artist_id === profile?.id &&
          (b.status === 'confirmed' || b.status === 'pending') &&
          new Date(b.event_date).getTime() > since
      )
      .sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime());
    return {
      upcomingShows: coming,
      nextShow: coming.find((b) => b.status === 'confirmed'),
      requests: coming.filter((b) => b.status === 'pending'),
    };
  }, [bookings, profile?.id]);

  const handleClaim = async (sosId: string) => {
    setClaimingId(sosId);
    setClaimFeedback(null);
    const result = await claimSosAlert(sosId);
    setClaimingId(null);

    if (result.success && result.manager_id) {
      setClaimFeedback({
        ok: true,
        msg: tr('Urgent show claimed & confirmed! Opening chat with the Event Manager...'),
      });
      router.push(`/chat/${result.manager_id}`);
      return;
    }

    setClaimFeedback({
      ok: false,
      msg: result.error || tr('Could not claim SOS alert.'),
    });
  };

  return (
    <View className="flex-1">
      <AppHeader
        title={myPortfolio?.stage_name || profile?.full_name || tr('Artist Studio')}
        subtitle={`${tr(myPortfolio?.category || 'Live Performer')} · ${tr(profile?.city || 'Punjab')}`}
      />

      <FormScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 16 }}>
        <View
          className="w-full self-center pt-4"
          style={{ paddingBottom: tabBarSpace + 24, maxWidth: CONTENT_MAX_WIDTH }}
        >
          <StageReveal delayMs={25}>
            <Text className="mb-3 font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
              {tr('Next show')}
            </Text>
            {nextShow ? (
              <Pressable
                onPress={() => router.push('/performer/bookings')}
                accessibilityRole="button"
                className="mb-5 rounded-3xl border border-white/60 dark:border-white/10 bg-white/80 dark:bg-[#241B1F]/80 p-5 active:opacity-85"
                style={glassCard}
              >
                <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                  {whenLabel(nextShow.event_date)}
                </Text>
                <Text className="mt-1 font-display text-lg font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                  {tr('{0} in {1}', tr(nextShow.event_type), tr(nextShow.city))}
                </Text>
                <View className="mt-2 flex-row items-center gap-1.5">
                  <Calendar size={13} color="#E11D48" />
                  <Text className="text-xs text-[#594E54] dark:text-[#DACFD4]">
                    {formatEventDate(nextShow.event_date)}, {formatEventTime(nextShow.event_date)}
                  </Text>
                </View>
                <View className="mt-1.5 flex-row items-center gap-1.5">
                  <MapPin size={13} color="#E11D48" />
                  <Text className="flex-1 text-xs text-[#594E54] dark:text-[#DACFD4]">
                    {nextShow.venue_address}
                  </Text>
                  <Text className="text-sm font-extrabold text-[#E11D48] dark:text-[#FF8FA5]">
                    {formatINR(nextShow.agreed_price)}
                  </Text>
                </View>
              </Pressable>
            ) : (
              <View
                className="mb-5 rounded-3xl border border-white/60 dark:border-white/10 bg-white/80 dark:bg-[#241B1F]/80 p-5"
                style={glassCard}
              >
                <Text className="text-xs leading-5 text-[#786C72] dark:text-[#A89BA1]">
                  {tr(
                    'No confirmed show yet. New stage videos in your portfolio help event managers pick you.'
                  )}
                </Text>
              </View>
            )}
          </StageReveal>

          <Pressable
            onPress={() => router.push('/artists')}
            accessibilityRole="button"
            className="mb-5 flex-row items-center gap-3 rounded-3xl border border-white/60 dark:border-white/10 bg-white/80 dark:bg-[#241B1F]/80 p-4 active:opacity-85"
            style={glassCard}
          >
            <View className="h-10 w-10 rounded-2xl bg-[#FFF0F3] dark:bg-[#E11D48]/20 items-center justify-center">
              <UsersRound size={18} color={palette.brandStrong} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                {tr('Find other artists')}
              </Text>
              <Text className="mt-0.5 text-xs text-[#786C72] dark:text-[#A89BA1]">
                {tr('See their profile, chat with them or call them.')}
              </Text>
            </View>
            <ChevronRight size={16} color="#A89BA1" />
          </Pressable>

          {requests.length > 0 && (
            <StageReveal delayMs={45}>
              <View className="mb-3 flex-row items-center justify-between">
                <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                  {tr('New requests ({0})', requests.length)}
                </Text>
                <Pressable
                  onPress={() => router.push('/performer/bookings')}
                  accessibilityRole="button"
                >
                  <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                    {tr('See all')}
                  </Text>
                </Pressable>
              </View>
              {requests.slice(0, 3).map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  viewerRole="artist"
                  onChat={() => router.push(`/chat/${booking.manager_id}`)}
                  onUpdateStatus={(status) => updateBookingStatus(booking.id, status)}
                  onMakeOffer={(price) => makePriceOffer(booking.id, price)}
                />
              ))}
            </StageReveal>
          )}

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
                {tr(claimFeedback.msg)}
              </Text>
            </View>
          )}

          <StageReveal delayMs={100}>
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center gap-2">
                <PulsingDot size={8} color="#F04E14" />
                <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                  {tr('Urgent SOS Radar ({0})', openSosAlerts.length)}
                </Text>
              </View>
              <View className="rounded-full bg-[#FFF3EC] dark:bg-[#F04E14]/15 border border-[#FFD3BF] dark:border-[#F04E14]/40 px-2.5 py-0.5">
                <Text className="text-[11px] font-bold text-[#C2390A] dark:text-[#FFAE8C]">
                  {tr('First-to-Claim')}
                </Text>
              </View>
            </View>

            {openSosAlerts.length === 0 ? (
              <View className="rounded-3xl border border-dashed border-[#DACFD4] dark:border-white/15 bg-white/70 dark:bg-white/[0.08] p-7 items-center mb-6" style={glassCard}>
                <Sparkles size={24} color={palette.brandStrong} />
                <Text className="font-display text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3] mt-3">
                  {tr('All SOS broadcasts covered right now')}
                </Text>
                <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] text-center mt-1 leading-5">
                  {tr('All artists receive urgent SOS broadcast alerts by default across Punjab.')}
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
                    style={dropShadow({
                      shadowColor: palette.sos,
                      shadowOpacity: 0.18,
                      shadowRadius: 18,
                      shadowOffset: { width: 0, height: 9 },
                    })}
                  >
                    <View className="flex-row items-center justify-between gap-2 mb-2.5">
                      <View className="flex-row items-center gap-2 flex-wrap">
                        <View className="flex-row items-center gap-1.5 bg-[#F04E14] px-2.5 py-1 rounded-full">
                          <Radio size={10} color="#FFFFFF" />
                          <Text className="text-[11px] font-bold text-white">
                            {tr('SOS · {0}', tr(alert.required_category))}
                          </Text>
                        </View>
                        {isCategoryMatch && (
                          <View className="bg-[#FFF0F3] dark:bg-[#E11D48]/20 border border-[#FFC9D3] dark:border-[#E11D48]/40 px-2.5 py-1 rounded-full">
                            <Text className="text-[11px] font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                              {tr('Exact Match')}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text className="font-display text-xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                        {formatINR(alert.offered_price)}
                      </Text>
                    </View>

                    <Text className="font-display text-lg font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                      {tr('{0} in {1}', tr(alert.event_type), tr(alert.city))}
                    </Text>

                    <View className="flex-row items-center gap-1.5 mt-1.5">
                      <MapPin size={13} color="#F04E14" />
                      <Text className="text-xs font-medium text-[#594E54] dark:text-[#DACFD4] flex-1">
                        {alert.venue_address}
                      </Text>
                    </View>

                    <Text className="text-[11px] text-[#786C72] dark:text-[#A89BA1] mt-1.5">
                      {tr('Broadcast {0} · {1}', timeAgo(alert.created_at), alert.manager?.full_name || tr('Punjab Event Coordinator'))}
                    </Text>

                    {alert.notes ? (
                      <Text className="mt-3 text-xs text-[#594E54] dark:text-[#DACFD4] bg-white/60 dark:bg-white/[0.07] border border-white/50 dark:border-white/10 rounded-2xl p-3 leading-5">
                        {alert.notes}
                      </Text>
                    ) : null}

                    <GlassPressable
                      disabled={isClaiming}
                      onPress={() => void handleClaim(alert.id)}
                      className="mt-4 flex-row items-center justify-center gap-2 rounded-full bg-[#F04E14] py-3.5 active:opacity-90"
                    >
                      <Zap size={16} color="#FFFFFF" fill="#FFFFFF" />
                      <Text className="text-xs font-bold text-white">
                        {isClaiming
                          ? tr('Claiming Show...')
                          : tr('Accept Urgent Show (1-Tap)')}
                      </Text>
                    </GlassPressable>
                  </View>
                );
              })
            )}
          </StageReveal>

          <StageReveal delayMs={60}>
            <View className="mt-2 rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-5 mb-5" style={glassCard}>
              <View className="flex-row items-center justify-between mb-4">
                <View className="flex-1 pr-3">
                  <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                    {tr('Availability Controls')}
                  </Text>
                  <Text className="font-display text-lg font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                    {tr('Manage Bookings')}
                  </Text>
                </View>

                <Pressable
                  onPress={() => router.push('/performer/portfolio')}
                  className="rounded-full bg-[#FFF0F3] dark:bg-[#E11D48]/20 border border-[#FFC9D3] dark:border-[#E11D48]/40 px-3.5 py-2 active:opacity-80"
                >
                  <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                    {tr('Edit Portfolio & Reels')}
                  </Text>
                </Pressable>
              </View>

              <View className="rounded-2xl bg-white/60 dark:bg-white/[0.07] border border-white/50 dark:border-white/10 px-4 py-3 flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-sm font-bold text-[#1C1418] dark:text-[#F7F1F3]">
                    {tr('Available for Bookings')}
                  </Text>
                  <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                    {tr('Turn off when you are not taking shows. Your reels stay visible.')}
                  </Text>
                </View>
                <GlassSwitch
                  value={isAvailable}
                  onValueChange={(val) => void flip('is_available', val)}
                  label={tr('Available for bookings')}
                />
              </View>

              <View className="mt-2.5 rounded-2xl bg-white/60 dark:bg-white/[0.07] border border-white/50 dark:border-white/10 px-4 py-3 flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-sm font-bold text-[#1C1418] dark:text-[#F7F1F3]">
                    {tr('Show my reels')}
                  </Text>
                  <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                    {tr('Your reels appear in the Reels feed for everyone.')}
                  </Text>
                </View>
                <GlassSwitch
                  value={showsReels}
                  onValueChange={(val) => void flip('show_reels', val)}
                  label={tr('Show my reels')}
                />
              </View>
              {switchError && (
                <Text className="mt-2.5 text-xs font-bold text-[#C2390A] dark:text-[#FFAE8C]">
                  {switchError}
                </Text>
              )}
            </View>
          </StageReveal>

          <StageReveal delayMs={45}>
            <ProfileCompletenessMeter
              profile={profile ?? null}
              portfolio={myPortfolio ?? null}
            />
          </StageReveal>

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
                  {reelCount} {reelCount === 1 ? tr('Reel') : tr('Reels')}
                </Text>
                <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                  {tr('Shown to Event Managers')}
                </Text>
              </View>

              <View style={{ width: statWidth, marginBottom: 12 }} className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-4">
                <View className="h-9 w-9 rounded-xl bg-[#FFF3EC] dark:bg-[#F04E14]/15 items-center justify-center mb-2.5">
                  <Radio size={17} color={palette.sos} />
                </View>
                <Text className="font-display text-xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                  {tr('{0} Live SOS', openSosAlerts.length)}
                </Text>
                <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                  {tr('Standby urgent openings')}
                </Text>
              </View>

              <View style={{ width: statWidth, marginBottom: 12 }} className="rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-4">
                <View className="h-9 w-9 rounded-xl bg-[#ECFDF5] dark:bg-[#10B981]/15 items-center justify-center mb-2.5">
                  <Calendar size={17} color={palette.success} />
                </View>
                <Text className="font-display text-xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                  {upcomingShows.length} {upcomingShows.length === 1 ? tr('Show') : tr('Shows')}
                </Text>
                <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] mt-0.5">
                  {tr('Confirmed & pending')}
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
                  {tr('Current base package')}
                </Text>
              </View>
            </View>
          </StageReveal>

        </View>
      </FormScrollView>
    </View>
  );
}
