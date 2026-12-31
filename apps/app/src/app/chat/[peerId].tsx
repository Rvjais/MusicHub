import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Ban,
  ChevronRight,
  EllipsisVertical,
  FileText,
  Phone,
  PhoneMissed,
  Send,
} from 'lucide-react-native';
import { GlassPressable } from '@/components/glass';
import { InkIcon } from '@/components/InkIcon';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  formatEventDate,
  formatINR,
  getInitials,
} from '@showwale/shared';
import { useCalls } from '@/context/CallContext';
import { useShowWale } from '@/context/ShowWaleContext';
import { describeCall } from '@/lib/calls/format';
import { CONTENT_MAX_WIDTH, shadow } from '@/theme/glass';
import { KeyboardLift } from '@/components/keyboard';
import { timeAgo, tr } from '@/lib/i18n';

export default function DirectChatScreen() {
  const router = useRouter();
  const { peerId } = useLocalSearchParams<{ peerId: string }>();
  const {
    profile,
    artists,
    bookings,
    messages,
    conversations,
    sendMessage,
    markThreadRead,
  } = useShowWale();

  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const insets = useSafeAreaInsets();
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const { calls, blockedIds, startCall, setBlocked } = useCalls();
  const isBlocked = blockedIds.includes(peerId);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const peerArtist = useMemo(
    () => artists.find((a) => a.artist_id === peerId) ?? null,
    [artists, peerId]
  );

  const sharedBooking = useMemo(
    () =>
      bookings.find(
        (b) =>
          (b.manager_id === peerId && b.artist_id === profile?.id) ||
          (b.artist_id === peerId && b.manager_id === profile?.id)
      ) ?? null,
    [bookings, peerId, profile?.id]
  );

  const peer = conversations.find((c) => c.peer.id === peerId)?.peer ?? null;
  const peerName =
    peerArtist?.stage_name ||
    (sharedBooking?.manager_id === peerId
      ? sharedBooking.manager?.full_name
      : sharedBooking?.artist?.full_name) ||
    peer?.full_name ||
    tr('MehfilAdda Partner');

  const peerSubtitle = peerArtist
    ? `${tr(peerArtist.category)} · ${tr(peerArtist.profile?.city || 'Punjab')}`
    : tr('Event Coordinator · {0}', tr(sharedBooking?.city || 'Punjab'));

  const peerAvatar =
    peerArtist?.profile?.avatar_url ||
    (sharedBooking?.manager_id === peerId
      ? sharedBooking.manager?.avatar_url
      : sharedBooking?.artist?.avatar_url) ||
    peer?.avatar_url ||
    null;

  const openProfile = () =>
    router.push(peerArtist ? `/artist/${peerId}` : `/manager-profile/${peerId}`);

  const threadMessages = useMemo(() => {
    if (!profile || !peerId) return [];
    return messages
      .filter(
        (m) =>
          (m.sender_id === profile.id && m.receiver_id === peerId) ||
          (m.sender_id === peerId && m.receiver_id === profile.id)
      )
      .sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
  }, [messages, profile, peerId]);

  /** Messages and finished calls, oldest first. */
  const timeline = useMemo(() => {
    const rows = threadMessages.map((message) => ({
      at: message.created_at,
      message,
      call: null as { id: string; text: string; missed: boolean } | null,
    }));
    for (const call of calls) {
      if (!profile || (call.caller_id !== peerId && call.callee_id !== peerId)) continue;
      const described = describeCall(call, profile.id);
      if (described) {
        rows.push({
          at: call.created_at,
          message: null as never,
          call: { id: call.id, ...described },
        });
      }
    }
    return rows.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  }, [threadMessages, calls, profile, peerId]);

  const handleCall = async () => {
    setMenuOpen(false);
    setNotice(null);
    if (!peerId) return;
    if (isBlocked) {
      setNotice(tr('Unblock {0} to call.', peerName));
      return;
    }
    const { error } = await startCall({ id: peerId, name: peerName, avatar: peerAvatar });
    if (error) setNotice(error);
  };

  const handleBlock = async () => {
    setMenuOpen(false);
    if (!peerId) return;
    const { error } = await setBlocked(peerId, !isBlocked);
    setNotice(
      error ??
        (isBlocked
          ? tr('{0} can call and message you again.', peerName)
          : tr('{0} can no longer call or message you.', peerName))
    );
  };

  useEffect(() => {
    if (peerId) {
      void markThreadRead(peerId);
    }
  }, [peerId, threadMessages.length, markThreadRead]);

  useEffect(() => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 60);
  }, [timeline.length]);

  // Keep the latest message in view when the keyboard takes half the screen.
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => {
      setTyping(true);
      scrollRef.current?.scrollToEnd({ animated: true });
    });
    const hidden = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  const handleSend = async (overrideText?: string) => {
    const content = (overrideText ?? draft).trim();
    if (!peerId || !content || sending) return;
    if (!overrideText) setDraft('');
    setSending(true);
    setNotice(null);
    const { error } = await sendMessage({
      receiverId: peerId,
      content,
      bookingId: sharedBooking?.id ?? null,
    });
    setSending(false);
    if (error) {
      if (!overrideText) setDraft(content);
      setNotice(
        isBlocked
          ? tr('Unblock {0} to send messages.', peerName)
          : tr("Your message wasn't sent. Please try again.")
      );
    }
  };

  const handleSendQuickContract = () => {
    const summary = sharedBooking
      ? `Quick Contract Summary: ${sharedBooking.event_type} at ${sharedBooking.venue_address}, ${sharedBooking.city} on ${formatEventDate(sharedBooking.event_date)}. Agreed fee: ${formatINR(sharedBooking.agreed_price)} (${sharedBooking.status.toUpperCase()}).`
      : 'Quick Contract Summary: Requesting confirmation of soundcheck timing, set duration, and stage arrival details in Punjab.';
    void handleSend(summary);
  };

  return (
    <View className="flex-1">
      {/* Translucent glass chat header */}
      <View
        className="bg-white/70 dark:bg-white/[0.08] px-4 pb-3 border-b border-[#EEE5E8] dark:border-white/10"
        style={{ paddingTop: insets.top + 12 }}
      >
        <View
          className="w-full self-center flex-row items-center justify-between gap-2"
          style={{ maxWidth: CONTENT_MAX_WIDTH }}
        >
          <View className="flex-row items-center gap-2.5 flex-1">
            <GlassPressable
              onPress={() => router.back()}
              className="h-9 w-9 rounded-full bg-white dark:bg-[#2D2428] border border-[#ECE3E6] dark:border-white/10 items-center justify-center"
            >
              <InkIcon icon={ArrowLeft} size={17} />
            </GlassPressable>

            <Pressable
              onPress={openProfile}
              accessibilityRole="button"
              accessibilityLabel={tr('Open profile of {0}', peerName)}
              hitSlop={6}
              className="relative active:opacity-80"
            >
              {peerAvatar ? (
                <Image
                  source={{ uri: peerAvatar }}
                  className="h-10 w-10 rounded-full bg-[#F5EEF0] dark:bg-white/10 border border-[#ECE3E6] dark:border-white/10"
                  style={{ width: 40, height: 40, borderRadius: 20, flexShrink: 0 }}
                  resizeMode="cover"
                />
              ) : (
                <View className="h-10 w-10 rounded-full bg-[#FFF0F3] dark:bg-[#E11D48]/20 items-center justify-center">
                  <Text className="text-xs font-extrabold text-[#E11D48] dark:text-[#FF8FA5]">
                    {getInitials(peerName)}
                  </Text>
                </View>
              )}
              <View className="h-2.5 w-2.5 rounded-full bg-[#10B981] border-2 border-white absolute bottom-0 right-0" />
            </Pressable>

            <Pressable onPress={openProfile} className="flex-1 active:opacity-80">
              <View className="flex-row items-center gap-1.5">
                <Text
                  className="font-display text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3]"
                  numberOfLines={1}
                >
                  {peerName}
                </Text>
                {peerArtist?.is_verified && (
                  <BadgeCheck size={14} color="#E11D48" fill="#FFF0F3" />
                )}
              </View>
              <Text className="text-[11px] text-[#786C72] dark:text-[#A89BA1]" numberOfLines={1}>
                {peerSubtitle}
              </Text>
            </Pressable>
          </View>

          <GlassPressable
            onPress={() => void handleCall()}
            accessibilityRole="button"
            accessibilityLabel={tr('Call {0}', peerName)}
            className="h-10 w-10 rounded-full bg-[#E11D48] items-center justify-center active:opacity-85"
          >
            <Phone size={17} color="#FFFFFF" />
          </GlassPressable>
          <Pressable
            onPress={() => setMenuOpen((open) => !open)}
            accessibilityRole="button"
            accessibilityLabel={tr('Chat menu')}
            accessibilityState={{ expanded: menuOpen }}
            className="h-10 w-8 items-center justify-center active:opacity-70"
          >
            <InkIcon icon={EllipsisVertical} size={19} />
          </Pressable>
        </View>
      </View>

      {menuOpen && (
        <View
          className="absolute inset-0"
          style={{ zIndex: 30 }}
          pointerEvents="box-none"
        >
          <Pressable
            className="absolute inset-0"
            accessibilityLabel={tr('Close menu')}
            onPress={() => setMenuOpen(false)}
          />
          <View
            className="w-full self-center items-end px-4"
            style={{ maxWidth: CONTENT_MAX_WIDTH, paddingTop: insets.top + 62 }}
            pointerEvents="box-none"
          >
            <View
              className="rounded-2xl border border-[#ECE3E6] dark:border-white/10 bg-white dark:bg-[#2D2428] py-1.5"
              style={{ minWidth: 190, ...shadow.md }}
            >
              <Pressable
                onPress={() => void handleCall()}
                accessibilityRole="menuitem"
                className="flex-row items-center gap-3 px-4 py-3 active:opacity-70"
              >
                <Phone size={16} color="#E11D48" />
                <Text className="text-sm font-semibold text-[#1C1418] dark:text-[#F7F1F3]">
                  {tr('Voice call')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => void handleBlock()}
                accessibilityRole="menuitem"
                className="flex-row items-center gap-3 px-4 py-3 active:opacity-70"
              >
                <Ban size={16} color="#C2390A" />
                <Text className="text-sm font-semibold text-[#C2390A] dark:text-[#FFAE8C]">
                  {isBlocked ? tr('Unblock') : tr('Block')}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}

      {/* Pinned Booking Banner */}
      {sharedBooking && (
        <Pressable
          onPress={() =>
            router.push(
              profile?.role === 'artist'
                ? '/performer/bookings'
                : '/manager/bookings'
            )
          }
          className="px-4 pt-3"
        >
          <View
            className={`w-full self-center flex-row items-center justify-between rounded-2xl bg-white/80 dark:bg-[#241B1F]/80 border px-3.5 py-2.5 ${
              sharedBooking.is_sos_booking
                ? 'border-[#FFD3BF] dark:border-[#F04E14]/40'
                : 'border-white/60 dark:border-white/10'
            }`}
            style={{ maxWidth: CONTENT_MAX_WIDTH, ...shadow.sm }}
          >
            <View className="flex-row items-center gap-2.5 flex-1">
              <View
                className={`h-8 w-8 rounded-xl items-center justify-center ${
                  sharedBooking.is_sos_booking ? 'bg-[#FFF3EC] dark:bg-[#F04E14]/15' : 'bg-[#FFF0F3] dark:bg-[#E11D48]/20'
                }`}
              >
                <Calendar
                  size={14}
                  color={sharedBooking.is_sos_booking ? '#F04E14' : '#E11D48'}
                />
              </View>
              <View className="flex-1">
                <Text
                  className="text-xs font-extrabold text-[#1C1418] dark:text-[#F7F1F3]"
                  numberOfLines={1}
                >
                  {sharedBooking.is_sos_booking ? tr('SOS Show') : tr('Booking')} ·{' '}
                  {sharedBooking.venue_address}
                </Text>
                <Text className="text-[11px] text-[#786C72] dark:text-[#A89BA1]">
                  {formatEventDate(sharedBooking.event_date)} ·{' '}
                  {formatINR(sharedBooking.agreed_price)} (
                  {tr(sharedBooking.status)})
                </Text>
              </View>
            </View>
            <ChevronRight size={15} color="#A89BA1" />
          </View>
        </Pressable>
      )}

      <KeyboardLift className="flex-1">
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          className="flex-1 px-4 pt-4"
          contentContainerStyle={{ paddingBottom: 16 }}
        >
          <View className="w-full self-center" style={{ maxWidth: CONTENT_MAX_WIDTH }}>
            <View className="self-center rounded-full border border-white/60 dark:border-white/10 bg-white/80 dark:bg-[#241B1F]/80 px-3 py-1 mb-4">
              <Text className="text-[11px] font-bold text-[#786C72] dark:text-[#A89BA1]">
                {tr('Today')}
              </Text>
            </View>

            {timeline.length === 0 ? (
              <View className="rounded-3xl border border-dashed border-[#DACFD4] dark:border-white/15 bg-white/70 dark:bg-white/[0.08] p-6 items-center mt-4">
                <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                  {tr('Coordinate with {0}', peerName)}
                </Text>
                <Text className="text-xs text-[#786C72] dark:text-[#A89BA1] text-center mt-1.5 leading-5">
                  {tr(
                    'Lock song requests, soundcheck times, green room access, or urgent dispatch logistics in real time.'
                  )}
                </Text>
              </View>
            ) : (
              timeline.map(({ message: msg, call }) => {
                if (call) {
                  const Icon = call.missed ? PhoneMissed : Phone;
                  return (
                    <Pressable
                      key={call.id}
                      onPress={() => void handleCall()}
                      accessibilityRole="button"
                      accessibilityLabel={tr('{0}. Call back', tr(call.text))}
                      className="mb-3 self-center flex-row items-center gap-2 rounded-full border border-white/60 dark:border-white/10 bg-white/80 dark:bg-[#241B1F]/80 px-3.5 py-2 active:opacity-80"
                    >
                      <Icon size={13} color={call.missed ? '#E11D48' : '#786C72'} />
                      <Text
                        className={`text-xs font-semibold ${
                          call.missed
                            ? 'text-[#E11D48] dark:text-[#FF8FA5]'
                            : 'text-[#594E54] dark:text-[#D9CDD2]'
                        }`}
                      >
                        {tr(call.text)}
                      </Text>
                    </Pressable>
                  );
                }
                const isMine = msg.sender_id === profile?.id;
                return (
                  <View
                    key={msg.id}
                    className={`mb-3 flex-row items-end gap-2 ${
                      isMine ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {!isMine && (
                      <View
                        className="h-7 w-7 rounded-full overflow-hidden bg-[#FFF0F3] dark:bg-[#E11D48]/20 items-center justify-center mb-4"
                        style={{ width: 28, height: 28, borderRadius: 14, overflow: 'hidden', flexShrink: 0 }}
                      >
                        {peerAvatar ? (
                          <Image
                            source={{ uri: peerAvatar }}
                            className="w-full h-full"
                            style={{ width: 28, height: 28 }}
                            resizeMode="cover"
                          />
                        ) : (
                          <Text className="text-[10px] font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                            {getInitials(peerName)}
                          </Text>
                        )}
                      </View>
                    )}

                    <View
                      className={`max-w-[78%] ${
                        isMine ? 'items-end' : 'items-start'
                      }`}
                    >
                      <View
                        className={`rounded-2xl px-4 py-3 ${
                          isMine
                            ? 'bg-[#E11D48] rounded-br-sm'
                            : 'bg-white/85 dark:bg-[#241B1F]/90 border border-white/60 dark:border-white/10 rounded-bl-sm'
                        }`}
                      >
                        <Text
                          className={`text-sm leading-5 ${
                            isMine ? 'text-white' : 'text-[#1C1418] dark:text-[#F7F1F3]'
                          }`}
                        >
                          {msg.content}
                        </Text>
                      </View>
                      <Text className="text-[10px] text-[#A89BA1] dark:text-[#786C72] mt-1 px-1">
                        {timeAgo(msg.created_at)}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>

        {/* Quick Contract Chip + Glass Composer Bar */}
        <View
          className="border-t border-[#EEE5E8] dark:border-white/10 bg-white/80 dark:bg-[#241B1F]/80 px-4 pt-2.5"
          style={{ ...shadow.md, paddingBottom: typing ? 12 : Math.max(insets.bottom + 6, 12) }}
        >
          <View className="w-full self-center" style={{ maxWidth: CONTENT_MAX_WIDTH }}>
            {notice && (
              <Text
                className="mb-2 text-xs font-semibold text-[#C2390A] dark:text-[#FFAE8C]"
                accessibilityLiveRegion="polite"
              >
                {tr(notice)}
              </Text>
            )}
            {/* Two artists have no booking to confirm. */}
            {!(profile?.role === 'artist' && peerArtist) && (
              <View className="flex-row justify-end mb-2">
                <Pressable
                  onPress={handleSendQuickContract}
                  className="flex-row items-center gap-1.5 rounded-full bg-[#FFF0F3] dark:bg-[#E11D48]/20 border border-[#FFC9D3] dark:border-[#E11D48]/40 px-3 py-1.5 active:opacity-80"
                >
                  <FileText size={12} color="#E11D48" />
                  <Text className="text-[11px] font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                    {tr('Quick Contract')}
                  </Text>
                </Pressable>
              </View>
            )}

            <View className="flex-row items-center gap-2">
              <View className="flex-1 flex-row items-center rounded-full border border-white/50 dark:border-white/10 bg-white/60 dark:bg-white/[0.07] px-4 py-2">
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  onSubmitEditing={() => void handleSend()}
                  placeholder={tr('Type a message...')}
                  placeholderTextColor="#A89BA1"
                  className="flex-1 text-sm text-[#1C1418] dark:text-[#F7F1F3] py-1"
                  style={Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : undefined}
                />
              </View>

              <GlassPressable
                disabled={sending || !draft.trim()}
                onPress={() => void handleSend()}
                className={`h-11 w-11 rounded-full items-center justify-center active:opacity-85 ${
                  draft.trim()
                    ? 'bg-[#E11D48]'
                    : 'bg-white dark:bg-[#2D2428] border border-[#ECE3E6] dark:border-white/10'
                }`}
              >
                <Send
                  size={17}
                  color={draft.trim() ? '#FFFFFF' : '#A89BA1'}
                />
              </GlassPressable>
            </View>
          </View>
        </View>
      </KeyboardLift>
    </View>
  );
}
