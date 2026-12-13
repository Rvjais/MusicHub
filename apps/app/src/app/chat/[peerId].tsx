import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  ChevronRight,
  FileText,
  Mic,
  Paperclip,
  Send,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  formatEventDate,
  formatINR,
  formatRelativeTime,
  getInitials,
} from '@showwale/shared';
import { useShowWale } from '@/context/ShowWaleContext';

export default function DirectChatScreen() {
  const router = useRouter();
  const { peerId } = useLocalSearchParams<{ peerId: string }>();
  const {
    profile,
    artists,
    bookings,
    messages,
    sendMessage,
    markThreadRead,
  } = useShowWale();

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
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

  const peerName =
    peerArtist?.stage_name ||
    (sharedBooking?.manager_id === peerId
      ? sharedBooking.manager?.full_name
      : sharedBooking?.artist?.full_name) ||
    'ShowWale Partner';

  const peerSubtitle = peerArtist
    ? `${peerArtist.category} · ${peerArtist.profile?.city || 'Punjab'}`
    : `Event Coordinator · ${sharedBooking?.city || 'Punjab'}`;

  const peerAvatar =
    peerArtist?.profile?.avatar_url ||
    (sharedBooking?.manager_id === peerId
      ? sharedBooking.manager?.avatar_url
      : sharedBooking?.artist?.avatar_url) ||
    null;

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

  useEffect(() => {
    if (peerId) {
      void markThreadRead(peerId);
    }
  }, [peerId, threadMessages.length, markThreadRead]);

  useEffect(() => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 60);
  }, [threadMessages.length]);

  const handleSend = async (overrideText?: string) => {
    const content = (overrideText ?? draft).trim();
    if (!peerId || !content || sending) return;
    if (!overrideText) setDraft('');
    setSending(true);
    await sendMessage({
      receiverId: peerId,
      content,
      bookingId: sharedBooking?.id ?? null,
    });
    setSending(false);
  };

  const handleSendQuickContract = () => {
    const summary = sharedBooking
      ? `Quick Contract Summary: ${sharedBooking.event_type} at ${sharedBooking.venue_address}, ${sharedBooking.city} on ${formatEventDate(sharedBooking.event_date)}. Agreed fee: ${formatINR(sharedBooking.agreed_price)} (${sharedBooking.status.toUpperCase()}).`
      : `Quick Contract Summary: Requesting confirmation of soundcheck timing, set duration, and stage arrival details in Punjab.`;
    void handleSend(summary);
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F5F7FA]" edges={['top', 'bottom']}>
      {/* Clean Light Chat Header */}
      <View className="bg-white px-4 py-3 border-b border-[#E5EAF2]">
        <View className="max-w-4xl w-full self-center flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2.5 flex-1">
            <Pressable
              onPress={() => router.back()}
              className="h-9 w-9 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] items-center justify-center"
            >
              <ArrowLeft size={17} color="#0F172A" />
            </Pressable>

            <Pressable
              onPress={() => {
                if (peerArtist) router.push(`/artist/${peerArtist.artist_id}`);
              }}
              className="relative"
            >
              {peerAvatar ? (
                <Image
                  source={{ uri: peerAvatar }}
                  className="h-10 w-10 rounded-full bg-[#EEF3F8] border border-[#E2E8F0]"
                  style={{ width: 40, height: 40, borderRadius: 20, flexShrink: 0 }}
                  resizeMode="cover"
                />
              ) : (
                <View className="h-10 w-10 rounded-full bg-[#EEF4FF] items-center justify-center">
                  <Text className="text-xs font-extrabold text-[#1B5EFF]">
                    {getInitials(peerName)}
                  </Text>
                </View>
              )}
              <View className="h-2.5 w-2.5 rounded-full bg-[#10B981] border-2 border-white absolute bottom-0 right-0" />
            </Pressable>

            <View className="flex-1">
              <View className="flex-row items-center gap-1.5">
                <Text
                  className="font-display text-sm font-extrabold text-[#0F172A]"
                  numberOfLines={1}
                >
                  {peerName}
                </Text>
                <BadgeCheck size={14} color="#1B5EFF" fill="#EEF4FF" />
              </View>
              <Text className="text-[11px] text-[#64748B]" numberOfLines={1}>
                {peerSubtitle}
              </Text>
            </View>
          </View>
        </View>
      </View>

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
            className={`max-w-4xl w-full self-center flex-row items-center justify-between rounded-2xl bg-white border px-3.5 py-2.5 shadow-sm ${
              sharedBooking.is_sos_booking
                ? 'border-[#FECACA]'
                : 'border-[#E5EAF2]'
            }`}
          >
            <View className="flex-row items-center gap-2.5 flex-1">
              <View
                className={`h-8 w-8 rounded-xl items-center justify-center ${
                  sharedBooking.is_sos_booking ? 'bg-[#FEF2F2]' : 'bg-[#EEF4FF]'
                }`}
              >
                <Calendar
                  size={14}
                  color={sharedBooking.is_sos_booking ? '#EF4444' : '#1B5EFF'}
                />
              </View>
              <View className="flex-1">
                <Text
                  className="text-xs font-extrabold text-[#0F172A]"
                  numberOfLines={1}
                >
                  {sharedBooking.is_sos_booking ? 'SOS Gig' : 'Booking'} ·{' '}
                  {sharedBooking.venue_address}
                </Text>
                <Text className="text-[11px] text-[#64748B]">
                  {formatEventDate(sharedBooking.event_date)} ·{' '}
                  {formatINR(sharedBooking.agreed_price)} (
                  {sharedBooking.status})
                </Text>
              </View>
            </View>
            <ChevronRight size={15} color="#94A3B8" />
          </View>
        </Pressable>
      )}

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollRef}
          className="flex-1 px-4 pt-4"
          contentContainerStyle={{ paddingBottom: 16 }}
        >
          <View className="max-w-4xl w-full self-center">
            <View className="self-center rounded-full border border-[#E2E8F0] bg-white px-3 py-1 mb-4">
              <Text className="text-[11px] font-bold text-[#64748B]">
                Today
              </Text>
            </View>

            {threadMessages.length === 0 ? (
              <View className="rounded-3xl border border-dashed border-[#CBD5E1] bg-white p-6 items-center mt-4">
                <Text className="font-display text-base font-extrabold text-[#0F172A]">
                  Coordinate with {peerName}
                </Text>
                <Text className="text-xs text-[#64748B] text-center mt-1.5 leading-5">
                  Lock song requests, soundcheck times, green room access, or
                  urgent dispatch logistics in real time.
                </Text>
              </View>
            ) : (
              threadMessages.map((msg) => {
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
                        className="h-7 w-7 rounded-full overflow-hidden bg-[#EEF4FF] items-center justify-center mb-4"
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
                          <Text className="text-[10px] font-bold text-[#1B5EFF]">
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
                            ? 'bg-[#1B5EFF] rounded-br-sm'
                            : 'bg-white border border-[#E2E8F0] rounded-bl-sm'
                        }`}
                      >
                        <Text
                          className={`text-sm leading-5 ${
                            isMine ? 'text-white' : 'text-[#0F172A]'
                          }`}
                        >
                          {msg.content}
                        </Text>
                      </View>
                      <Text className="text-[10px] text-[#94A3B8] mt-1 px-1">
                        {formatRelativeTime(msg.created_at)}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>

        {/* Quick Contract Chip + Input Bar */}
        <View className="border-t border-[#E5EAF2] bg-white px-4 pt-2.5 pb-3">
          <View className="max-w-4xl w-full self-center">
            <View className="flex-row justify-end mb-2">
              <Pressable
                onPress={handleSendQuickContract}
                className="flex-row items-center gap-1.5 rounded-full bg-[#EEF4FF] border border-[#C7D7FE] px-3 py-1.5 active:opacity-80"
              >
                <FileText size={12} color="#1B5EFF" />
                <Text className="text-[11px] font-bold text-[#1B5EFF]">
                  Quick Contract
                </Text>
              </Pressable>
            </View>

            <View className="flex-row items-center gap-2">
              <View className="flex-1 flex-row items-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2">
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  onSubmitEditing={() => void handleSend()}
                  placeholder="Type a message..."
                  placeholderTextColor="#94A3B8"
                  className="flex-1 text-sm text-[#0F172A] py-1"
                />
                <View className="flex-row items-center gap-2.5 pl-2">
                  <Mic size={16} color="#94A3B8" />
                  <Paperclip size={16} color="#94A3B8" />
                </View>
              </View>

              <Pressable
                disabled={sending || !draft.trim()}
                onPress={() => void handleSend()}
                className={`h-11 w-11 rounded-full items-center justify-center active:opacity-85 ${
                  draft.trim()
                    ? 'bg-[#1B5EFF]'
                    : 'bg-[#F1F5F9] border border-[#E2E8F0]'
                }`}
              >
                <Send
                  size={17}
                  color={draft.trim() ? '#FFFFFF' : '#94A3B8'}
                />
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
