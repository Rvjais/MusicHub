import { useRouter } from 'expo-router';
import { Send, Trash2, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getInitials, type MediaComment } from '@showwale/shared';
import { GlassPressable } from '@/components/glass';
import { InkIcon } from '@/components/InkIcon';
import { KeyboardLift } from '@/components/keyboard';
import { useCoversApp } from '@/lib/calls/covering';
import { timeAgo, tr } from '@/lib/i18n';
import { addComment, loadComments, removeComment, type MediaRef } from '@/lib/media';
import { shadow } from '@/theme/glass';

/** The comments on one reel or photo, and the box to write one. */
export function CommentsSheet({
  media,
  userId,
  onClose,
}: {
  media: MediaRef;
  userId: string;
  onClose: () => void;
}) {
  useCoversApp(true);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [comments, setComments] = useState<MediaComment[] | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { artistId, url } = media;

  const refresh = useCallback(async () => {
    const res = await loadComments({ artistId, url });
    if (res.error) setError(res.error);
    // Keep what is on screen when only a refresh failed.
    setComments((old) => (res.error ? (old ?? []) : res.comments));
  }, [artistId, url]);

  useEffect(() => {
    let mounted = true;
    void loadComments({ artistId, url }).then((res) => {
      if (!mounted) return;
      setComments(res.comments);
      if (res.error) setError(res.error);
    });
    return () => {
      mounted = false;
    };
  }, [artistId, url]);

  const send = async () => {
    const content = draft.trim();
    if (!content || sending) return;
    setSending(true);
    setError(null);
    const res = await addComment(media, userId, content);
    if (res.error) setError(res.error);
    else {
      setDraft('');
      await refresh();
    }
    setSending(false);
  };

  const remove = async (id: string) => {
    setError(null);
    const res = await removeComment(media, id);
    if (res.error) setError(res.error);
    else setComments((old) => (old ?? []).filter((comment) => comment.id !== id));
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardLift className="flex-1">
        <View className="flex-1 justify-end">
          <Pressable
            className="absolute inset-0 bg-black/50"
            onPress={onClose}
            accessibilityLabel={tr('Close comments')}
          />
          <View
            className="w-full self-center rounded-t-3xl border border-[#ECE3E6] dark:border-white/10 bg-white dark:bg-[#1D1519]"
            style={{
              maxWidth: 560,
              height: '68%',
              paddingBottom: Math.max(insets.bottom, 12),
              ...shadow.lg,
            }}
          >
            <View className="flex-row items-center justify-between px-5 pt-4 pb-3 border-b border-[#EEE5E8] dark:border-white/10">
              <Text className="font-display text-base font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                {comments ? tr('Comments ({0})', comments.length) : tr('Comments')}
              </Text>
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel={tr('Close')}
                hitSlop={8}
                className="h-9 w-9 rounded-full bg-[#F7F1F3] dark:bg-white/10 items-center justify-center active:opacity-75"
              >
                <InkIcon icon={X} size={16} />
              </Pressable>
            </View>

            <ScrollView
              className="flex-1 px-5"
              contentContainerStyle={{ paddingVertical: 14 }}
              keyboardShouldPersistTaps="handled"
            >
              {!comments ? (
                <ActivityIndicator color="#E11D48" style={{ marginTop: 24 }} />
              ) : comments.length === 0 ? (
                <Text className="mt-6 text-center text-sm text-[#786C72] dark:text-[#A89BA1]">
                  {tr('No comments yet. Write the first one.')}
                </Text>
              ) : (
                comments.map((comment) => {
                  const openProfile =
                    comment.role === 'artist'
                      ? () => {
                          onClose();
                          router.push(`/artist/${comment.user_id}`);
                        }
                      : undefined;
                  return (
                    <View key={comment.id} className="mb-4 flex-row gap-3">
                      <Pressable
                        onPress={openProfile}
                        disabled={!openProfile}
                        accessibilityLabel={comment.name}
                        className="rounded-full bg-[#FFF0F3] dark:bg-[#E11D48]/20 items-center justify-center overflow-hidden"
                        style={{ width: 36, height: 36, flexShrink: 0 }}
                      >
                        {comment.avatar_url ? (
                          <Image
                            source={{ uri: comment.avatar_url }}
                            style={{ width: 36, height: 36 }}
                            resizeMode="cover"
                          />
                        ) : (
                          <Text className="text-[11px] font-extrabold text-[#E11D48] dark:text-[#FF8FA5]">
                            {getInitials(comment.name)}
                          </Text>
                        )}
                      </Pressable>
                      <View className="flex-1">
                        <View className="flex-row items-center gap-2">
                          <Text
                            onPress={openProfile}
                            className="shrink text-xs font-extrabold text-[#1C1418] dark:text-[#F7F1F3]"
                            numberOfLines={1}
                          >
                            {comment.name}
                          </Text>
                          <Text className="text-[11px] text-[#A89BA1]">
                            {timeAgo(comment.created_at)}
                          </Text>
                        </View>
                        <Text className="mt-0.5 text-sm leading-5 text-[#594E54] dark:text-[#DACFD4]">
                          {comment.content}
                        </Text>
                      </View>
                      {(comment.user_id === userId || artistId === userId) && (
                        <Pressable
                          onPress={() => void remove(comment.id)}
                          accessibilityRole="button"
                          accessibilityLabel={tr('Delete comment')}
                          hitSlop={6}
                          className="h-8 w-8 items-center justify-center active:opacity-70"
                        >
                          <Trash2 size={14} color="#A89BA1" />
                        </Pressable>
                      )}
                    </View>
                  );
                })
              )}
            </ScrollView>

            {error && (
              <Text className="px-5 pb-2 text-xs font-bold text-[#C2390A] dark:text-[#FFAE8C]">
                {tr(error)}
              </Text>
            )}
            <View className="flex-row items-end gap-2.5 px-4 pt-3 border-t border-[#EEE5E8] dark:border-white/10">
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder={tr('Write a comment...')}
                placeholderTextColor="#A89BA1"
                multiline
                maxLength={500}
                className="flex-1 rounded-3xl border border-[#ECE3E6] dark:border-white/10 bg-[#FBF7F8] dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3]"
                style={[
                  { maxHeight: 110 },
                  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null,
                ]}
              />
              <GlassPressable
                onPress={() => void send()}
                disabled={sending || !draft.trim()}
                accessibilityRole="button"
                accessibilityLabel={tr('Send comment')}
                className="h-11 w-11 rounded-full bg-[#E11D48] items-center justify-center active:opacity-85"
                style={{ opacity: sending || !draft.trim() ? 0.5 : 1 }}
              >
                <Send size={16} color="#FFFFFF" />
              </GlassPressable>
            </View>
          </View>
        </View>
      </KeyboardLift>
    </Modal>
  );
}
