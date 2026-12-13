import { useRouter } from 'expo-router';
import { MessageSquareText } from 'lucide-react-native';
import React from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { formatRelativeTime, getInitials } from '@showwale/shared';
import { AppHeader } from '@/components/AppHeader';
import { useShowWale } from '@/context/ShowWaleContext';

export function ChatInboxList({ title }: { title: string }) {
  const router = useRouter();
  const { conversations, profile } = useShowWale();

  return (
    <View className="flex-1 bg-[#F5F7FA]">
      <AppHeader
        title={title}
        subtitle="Direct event logistics & backstage messaging"
      />
      <ScrollView className="flex-1 px-4 pt-4">
        <View className="max-w-5xl w-full self-center pb-12">
          {conversations.length === 0 ? (
            <View className="mt-10 items-center rounded-3xl border border-dashed border-[#CBD5E1] bg-white p-8">
              <View className="h-14 w-14 rounded-2xl bg-[#EEF4FF] items-center justify-center">
                <MessageSquareText size={26} color="#1B5EFF" />
              </View>
              <Text className="mt-4 font-display text-lg font-extrabold text-[#0F172A]">
                No conversations yet
              </Text>
              <Text className="mt-1 text-center text-sm text-[#64748B]">
                {profile?.role === 'manager'
                  ? 'Open any Punjab artist profile or Reel and tap Message to discuss setlists and rates.'
                  : 'Incoming manager inquiries and SOS gig threads appear here automatically.'}
              </Text>
            </View>
          ) : (
            conversations.map((thread) => {
              const displayName =
                thread.peerStageName || thread.peer.full_name;
              return (
                <Pressable
                  key={thread.peer.id}
                  onPress={() => router.push(`/chat/${thread.peer.id}`)}
                  className="flex-row items-center gap-3.5 bg-white rounded-3xl border border-[#E5EAF2] p-4 mb-3 active:opacity-90 shadow-sm"
                >
                  {thread.peer.avatar_url ? (
                    <Image
                      source={{ uri: thread.peer.avatar_url }}
                      className="h-12 w-12 rounded-full bg-[#F1F5F9] border border-[#E2E8F0]"
                      style={{ width: 48, height: 48, borderRadius: 24, flexShrink: 0 }}
                      resizeMode="cover"
                    />
                  ) : (
                    <View className="h-12 w-12 rounded-full bg-[#EEF4FF] items-center justify-center">
                      <Text className="text-sm font-extrabold text-[#1B5EFF]">
                        {getInitials(displayName)}
                      </Text>
                    </View>
                  )}

                  <View className="flex-1">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text
                        className="text-sm font-extrabold text-[#0F172A] flex-1"
                        numberOfLines={1}
                      >
                        {displayName}
                      </Text>
                      <Text className="text-[11px] font-medium text-[#94A3B8]">
                        {formatRelativeTime(thread.lastMessage.created_at)}
                      </Text>
                    </View>

                    <Text className="text-xs font-semibold text-[#1B5EFF] mt-0.5">
                      {thread.peerCategory
                        ? `${thread.peerCategory} · ${thread.peer.city}`
                        : `Event Manager · ${thread.peer.city}`}
                    </Text>

                    <View className="flex-row items-center justify-between gap-2 mt-1">
                      <Text
                        className={`text-xs flex-1 ${
                          thread.unreadCount > 0
                            ? 'font-bold text-[#0F172A]'
                            : 'text-[#64748B]'
                        }`}
                        numberOfLines={1}
                      >
                        {thread.lastMessage.content}
                      </Text>
                      {thread.unreadCount > 0 && (
                        <View className="min-w-5 h-5 px-1.5 rounded-full bg-[#1B5EFF] items-center justify-center">
                          <Text className="text-[11px] font-bold text-white">
                            {thread.unreadCount}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}
