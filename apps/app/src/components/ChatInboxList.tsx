import { useRouter } from 'expo-router';
import { MessageSquareText, Phone, UsersRound } from 'lucide-react-native';
import React, { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { getInitials } from '@showwale/shared';
import { AppHeader } from '@/components/AppHeader';
import { GlassPressable } from '@/components/glass';
import { Tap } from '@/components/motion';
import { useCalls } from '@/context/CallContext';
import { useShowWale } from '@/context/ShowWaleContext';
import { CONTENT_MAX_WIDTH, shadow, useResponsive, useTabBarSpace } from '@/theme/glass';
import { timeAgo, tr } from '@/lib/i18n';

export function ChatInboxList({ title }: { title: string }) {
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const { conversations, profile } = useShowWale();
  const { startCall } = useCalls();
  const [callError, setCallError] = useState<{ id: string; text: string } | null>(null);
  const { columns } = useResponsive();
  const gridColumns = Math.min(columns, 2);

  return (
    <View className="flex-1">
      <AppHeader title={tr(title)} />
      <ScrollView className="flex-1 px-4 pt-4">
        <View
          className="w-full self-center"
          style={{ paddingBottom: tabBarSpace + 24, maxWidth: CONTENT_MAX_WIDTH }}
        >
          {profile?.role === 'artist' && (
            <Pressable
              onPress={() => router.push('/artists')}
              accessibilityRole="button"
              className="mb-4 flex-row items-center justify-center gap-2 rounded-full border border-[#FFC9D3] dark:border-[#E11D48]/40 bg-[#FFF0F3] dark:bg-[#E11D48]/20 py-3 active:opacity-80"
            >
              <UsersRound size={15} color="#E11D48" />
              <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                {tr('Find other artists')}
              </Text>
            </Pressable>
          )}
          {conversations.length === 0 ? (
            <View className="mt-10 items-center rounded-3xl border border-dashed border-[#DACFD4] dark:border-white/15 bg-white/70 dark:bg-white/[0.08] p-8">
              <View className="h-14 w-14 rounded-2xl bg-[#FFF0F3] dark:bg-[#E11D48]/20 items-center justify-center">
                <MessageSquareText size={26} color="#E11D48" />
              </View>
              <Text className="mt-4 font-display text-lg font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                {tr('No conversations yet')}
              </Text>
              {profile?.role === 'manager' && (
                <GlassPressable
                  onPress={() => router.push('/manager')}
                  className="mt-4 rounded-full bg-[#E11D48] px-5 py-2.5"
                >
                  <Text className="text-xs font-bold text-white">{tr('Explore Artists')}</Text>
                </GlassPressable>
              )}
            </View>
          ) : (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent:
                  gridColumns === 1 ? 'flex-start' : 'space-between',
              }}
            >
              {conversations.map((thread) => {
                const displayName =
                  thread.peerStageName || thread.peer.full_name;
                return (
                  <View
                    key={thread.peer.id}
                    style={{ width: gridColumns === 1 ? '100%' : '48.8%' }}
                  >
                <Tap
                  onPress={() => router.push(`/chat/${thread.peer.id}`)}
                  pressScale={0.985}
                  accessibilityRole="button"
                  className="flex-row items-center gap-3.5 bg-white/80 dark:bg-[#241B1F]/80 rounded-3xl border border-white/60 dark:border-white/10 p-4 mb-3 active:opacity-90"
                  style={shadow.sm}
                >
                  {thread.peer.avatar_url ? (
                    <Image
                      source={{ uri: thread.peer.avatar_url }}
                      className="h-12 w-12 rounded-full bg-[#F7F1F3] dark:bg-white/10 border border-[#ECE3E6] dark:border-white/10"
                      style={{ width: 48, height: 48, borderRadius: 24, flexShrink: 0 }}
                      resizeMode="cover"
                    />
                  ) : (
                    <View className="h-12 w-12 rounded-full bg-[#FFF0F3] dark:bg-[#E11D48]/20 items-center justify-center">
                      <Text className="text-sm font-extrabold text-[#E11D48] dark:text-[#FF8FA5]">
                        {getInitials(displayName)}
                      </Text>
                    </View>
                  )}

                  <View className="flex-1">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text
                        className="text-sm font-extrabold text-[#1C1418] dark:text-[#F7F1F3] flex-1"
                        numberOfLines={1}
                      >
                        {displayName}
                      </Text>
                      <Text className="text-[11px] font-medium text-[#A89BA1] dark:text-[#786C72]">
                        {timeAgo(thread.lastMessage.created_at)}
                      </Text>
                    </View>

                    <Text className="text-xs font-semibold text-[#E11D48] dark:text-[#FF8FA5] mt-0.5">
                      {thread.peerCategory
                        ? `${tr(thread.peerCategory)} · ${tr(thread.peer.city)}`
                        : tr('Event Manager · {0}', tr(thread.peer.city))}
                    </Text>

                    <View className="flex-row items-center justify-between gap-2 mt-1">
                      <Text
                        className={`text-xs flex-1 ${
                          thread.unreadCount > 0
                            ? 'font-bold text-[#1C1418] dark:text-[#F7F1F3]'
                            : 'text-[#786C72] dark:text-[#A89BA1]'
                        }`}
                        numberOfLines={1}
                      >
                        {thread.lastMessage.content}
                      </Text>
                      {thread.unreadCount > 0 && (
                        <View className="min-w-5 h-5 px-1.5 rounded-full bg-[#E11D48] items-center justify-center">
                          <Text className="text-[11px] font-bold text-white">
                            {thread.unreadCount}
                          </Text>
                        </View>
                      )}
                    </View>
                    {callError?.id === thread.peer.id && (
                      <Text className="mt-1.5 text-[11px] font-semibold text-[#C2390A] dark:text-[#FFAE8C]">
                        {tr(callError.text)}
                      </Text>
                    )}
                  </View>

                  <Pressable
                    onPress={(event) => {
                      event.stopPropagation();
                      setCallError(null);
                      void startCall({
                        id: thread.peer.id,
                        name: displayName,
                        avatar: thread.peer.avatar_url ?? null,
                      }).then(({ error }) => {
                        if (error) setCallError({ id: thread.peer.id, text: error });
                      });
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={tr('Call {0}', displayName)}
                    className="h-10 w-10 rounded-full bg-[#FFF0F3] dark:bg-[#E11D48]/20 items-center justify-center active:opacity-75"
                  >
                    <Phone size={16} color="#E11D48" />
                  </Pressable>
                </Tap>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
