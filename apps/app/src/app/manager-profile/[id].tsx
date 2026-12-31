import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, CalendarCheck2, MapPin, MessageSquare, Phone } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatEventDate, formatINR, formatMonth, getInitials, type Profile } from '@showwale/shared';
import { BrandedLoader } from '@/components/GlassSkeleton';
import { GlassPressable } from '@/components/glass';
import { InkIcon } from '@/components/InkIcon';
import { useCalls } from '@/context/CallContext';
import { useShowWale } from '@/context/ShowWaleContext';
import { tr } from '@/lib/i18n';
import { getSupabaseClient } from '@/lib/supabase';
import { CONTENT_MAX_WIDTH, shadow } from '@/theme/glass';

interface Summary {
  completed: number;
  upcoming: number;
}

/** An event manager as artists see them, opened from a chat. */
export default function ManagerProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile, bookings, loading } = useShowWale();
  const { startCall } = useCalls();
  const [person, setPerson] = useState<Profile | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const userId = profile?.id;

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase || !userId || !id) return;
    let mounted = true;
    void Promise.all([
      supabase
        .from('profiles')
        .select('id, role, full_name, city, avatar_url, created_at')
        .eq('id', id)
        .maybeSingle(),
      supabase.rpc('get_manager_summary', { p_manager: id }),
    ]).then(([who, totals]) => {
      if (!mounted) return;
      setPerson(who.data as Profile | null);
      setSummary(totals.error ? null : (totals.data as Summary | null));
      setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, [id, userId]);

  const together = useMemo(
    () =>
      bookings
        .filter((b) => b.manager_id === id && b.artist_id === userId)
        .sort((a, b) => new Date(b.event_date).getTime() - new Date(a.event_date).getTime()),
    [bookings, id, userId]
  );

  if (!loading && !profile) return <Redirect href="/login" />;
  if (loading || !ready) return <BrandedLoader />;
  if (person?.role === 'artist') return <Redirect href={`/artist/${person.id}`} />;

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const call = async () => {
    if (!person) return;
    setNotice(null);
    const { error } = await startCall({
      id: person.id,
      name: person.full_name,
      avatar: person.avatar_url ?? null,
    });
    if (error) setNotice(error);
  };

  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: insets.bottom + 24,
        paddingHorizontal: 16,
      }}
    >
      <View className="w-full self-center" style={{ maxWidth: CONTENT_MAX_WIDTH }}>
        <GlassPressable
          onPress={goBack}
          accessibilityRole="button"
          accessibilityLabel={tr('Go back')}
          className="h-10 w-10 rounded-full bg-white dark:bg-[#2D2428] border border-[#ECE3E6] dark:border-white/10 items-center justify-center"
        >
          <InkIcon icon={ArrowLeft} size={17} />
        </GlassPressable>

        {!person ? (
          <Text className="mt-16 text-center font-display text-lg font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
            {tr("This profile couldn't be opened")}
          </Text>
        ) : (
          <>
            <View
              className="mt-4 items-center rounded-3xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-6"
              style={shadow.md}
            >
              <View
                className="bg-[#FFF0F3] dark:bg-[#E11D48]/20 items-center justify-center overflow-hidden"
                style={{ width: 96, height: 96, borderRadius: 48 }}
              >
                {person.avatar_url ? (
                  <Image
                    source={{ uri: person.avatar_url }}
                    style={{ width: 96, height: 96 }}
                    resizeMode="cover"
                  />
                ) : (
                  <Text className="text-2xl font-extrabold text-[#E11D48] dark:text-[#FF8FA5]">
                    {getInitials(person.full_name)}
                  </Text>
                )}
              </View>
              <Text className="mt-3.5 text-center font-display text-2xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                {person.full_name}
              </Text>
              <Text className="mt-1 text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                {tr('Event Manager')}
              </Text>
              {person.city ? (
                <View className="mt-2 flex-row items-center gap-1.5">
                  <MapPin size={13} color="#786C72" />
                  <Text className="text-xs text-[#786C72] dark:text-[#A89BA1]">
                    {tr('{0}, Punjab', tr(person.city))}
                  </Text>
                </View>
              ) : null}
              {person.created_at ? (
                <Text className="mt-1 text-xs text-[#786C72] dark:text-[#A89BA1]">
                  {tr('On MehfilAdda since {0}', formatMonth(new Date(person.created_at)))}
                </Text>
              ) : null}

              {summary && (
                <View className="mt-5 w-full flex-row gap-3">
                  {(
                    [
                      [summary.completed, tr('Shows completed')],
                      [summary.upcoming, tr('Upcoming shows')],
                    ] as const
                  ).map(([count, label]) => (
                    <View
                      key={label}
                      className="flex-1 items-center rounded-2xl bg-white/60 dark:bg-white/[0.07] border border-[#ECE3E6] dark:border-white/10 py-3"
                    >
                      <Text className="font-display text-xl font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                        {count}
                      </Text>
                      <Text className="mt-0.5 text-[11px] text-[#786C72] dark:text-[#A89BA1]">
                        {label}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {person.id !== userId && (
                <View className="mt-5 w-full flex-row gap-3">
                  <GlassPressable
                    onPress={() => router.navigate(`/chat/${person.id}`)}
                    accessibilityRole="button"
                    className="flex-1 flex-row items-center justify-center gap-2 rounded-full bg-[#1A1417] py-3.5 active:opacity-85"
                  >
                    <MessageSquare size={16} color="#FFFFFF" />
                    <Text className="text-xs font-bold text-white">{tr('Message')}</Text>
                  </GlassPressable>
                  <GlassPressable
                    onPress={() => void call()}
                    accessibilityRole="button"
                    className="flex-1 flex-row items-center justify-center gap-2 rounded-full bg-[#E11D48] py-3.5 active:opacity-85"
                  >
                    <Phone size={16} color="#FFFFFF" />
                    <Text className="text-xs font-bold text-white">{tr('Voice call')}</Text>
                  </GlassPressable>
                </View>
              )}
              {notice && (
                <Text className="mt-3 text-center text-xs font-bold text-[#C2390A] dark:text-[#FFAE8C]">
                  {notice}
                </Text>
              )}
            </View>

            {together.length > 0 && (
              <>
                <Text className="mt-6 mb-2.5 font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                  {tr('Your shows together')}
                </Text>
                {together.map((booking) => (
                  <View
                    key={booking.id}
                    className="mb-2.5 flex-row items-center gap-3 rounded-2xl bg-white/80 dark:bg-[#241B1F]/80 border border-white/60 dark:border-white/10 p-4"
                  >
                    <CalendarCheck2 size={18} color="#E11D48" />
                    <View className="flex-1">
                      <Text className="text-xs font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                        {tr(booking.event_type)} · {tr(booking.city)}
                      </Text>
                      <Text className="mt-0.5 text-[11px] text-[#786C72] dark:text-[#A89BA1]">
                        {formatEventDate(booking.event_date)} · {formatINR(booking.agreed_price)} (
                        {tr(booking.status)})
                      </Text>
                    </View>
                  </View>
                ))}
              </>
            )}
          </>
        )}
      </View>
    </ScrollView>
  );
}
