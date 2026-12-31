import { useEffect, useSyncExternalStore } from 'react';
import type { MediaComment, MediaStats } from '@showwale/shared';
import { notifyOther } from '@/lib/push/notify';
import { getSupabaseClient } from '@/lib/supabase';

/** A reel or photo in an artist's portfolio. */
export interface MediaRef {
  artistId: string;
  url: string;
}

const NONE: MediaStats = { likes: 0, comments: 0, liked: false, saved: false };
const FAILED = "That didn't work. Please try again.";
/** The server answers for at most this many at once. */
const BATCH = 500;

export const mediaKey = ({ artistId, url }: MediaRef) => `${artistId}:${url}`;

// Kept outside the screens, so a like in the feed also shows on the artist's page.
let stats: Record<string, MediaStats> = {};
let owner: string | null = null;
/** Being saved right now, as table:media. */
const busy = new Set<string>();
const isBusy = (key: string) =>
  busy.has(`media_likes:${key}`) || busy.has(`media_saves:${key}`);
const listeners = new Set<() => void>();

function change(next: Record<string, MediaStats>): void {
  stats = next;
  listeners.forEach((listener) => listener());
}

function patch(media: MediaRef, update: (old: MediaStats) => MediaStats): void {
  const key = mediaKey(media);
  change({ ...stats, [key]: update(stats[key] ?? NONE) });
}

async function load(urls: string[], userId: string | null): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase || urls.length === 0) return;
  for (let i = 0; i < urls.length; i += BATCH) {
    const batch = urls.slice(i, i + BATCH);
    const { data, error } = await supabase.rpc('get_media_stats', { p_urls: batch });
    if (error || owner !== userId) return;
    const asked = new Set(batch);
    // Whatever the server leaves out has no likes or comments (any more). One
    // that is being changed right now keeps what the person just did.
    const next = Object.fromEntries(
      Object.entries(stats).filter(
        ([key]) => isBusy(key) || !asked.has(key.slice(key.indexOf(':') + 1))
      )
    );
    for (const row of (data ?? []) as (MediaStats & { artist_id: string; url: string })[]) {
      const key = mediaKey({ artistId: row.artist_id, url: row.url });
      if (isBusy(key)) continue;
      next[key] = {
        likes: row.likes,
        comments: row.comments,
        liked: row.liked,
        saved: row.saved,
      };
    }
    change(next);
  }
}

/** Likes, comments and saves of these reels and photos, fresh whenever `active`. */
export function useMediaStats(
  items: MediaRef[],
  userId: string | null,
  active: boolean
): (media: MediaRef) => MediaStats {
  const all = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => stats,
    () => stats
  );
  const urls = [...new Set(items.map((item) => item.url))].join('\n');
  useEffect(() => {
    if (owner !== userId) {
      owner = userId;
      change({});
    }
    if (active && urls) void load(urls.split('\n'), userId);
  }, [urls, userId, active]);
  return (media) => all[mediaKey(media)] ?? NONE;
}

/** Shows the change at once and takes it back if the server refuses. */
async function toggle(
  table: 'media_likes' | 'media_saves',
  media: MediaRef,
  userId: string
): Promise<{ error?: string }> {
  const supabase = getSupabaseClient();
  const key = mediaKey(media);
  if (!supabase) return { error: FAILED };
  const job = `${table}:${key}`;
  if (busy.has(job)) return {};
  busy.add(job);
  const old = stats[key] ?? NONE;
  const liking = table === 'media_likes';
  const on = liking ? !old.liked : !old.saved;
  patch(media, (s) =>
    liking
      ? { ...s, liked: on, likes: Math.max(0, s.likes + (on ? 1 : -1)) }
      : { ...s, saved: on }
  );
  try {
    const { error } = on
      ? await supabase
          .from(table)
          .insert({ user_id: userId, artist_id: media.artistId, media_url: media.url })
      : await supabase
          .from(table)
          .delete()
          .eq('user_id', userId)
          .eq('artist_id', media.artistId)
          .eq('media_url', media.url);
    // 23505: already there, for example from another phone.
    if (error && error.code !== '23505') {
      patch(media, (s) =>
        liking ? { ...s, liked: old.liked, likes: old.likes } : { ...s, saved: old.saved }
      );
      return { error: FAILED };
    }
    return {};
  } finally {
    busy.delete(job);
  }
}

export const toggleLike = (media: MediaRef, userId: string) =>
  toggle('media_likes', media, userId);
export const toggleSave = (media: MediaRef, userId: string) =>
  toggle('media_saves', media, userId);

export async function loadComments(
  media: MediaRef
): Promise<{ comments: MediaComment[]; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { comments: [], error: FAILED };
  const { data, error } = await supabase.rpc('get_media_comments', {
    p_artist: media.artistId,
    p_url: media.url,
  });
  if (error) return { comments: [], error: "Comments couldn't be loaded." };
  return { comments: (data ?? []) as MediaComment[] };
}

export async function addComment(
  media: MediaRef,
  userId: string,
  content: string
): Promise<{ error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: FAILED };
  const { data, error } = await supabase
    .from('media_comments')
    .insert({ user_id: userId, artist_id: media.artistId, media_url: media.url, content })
    .select('id')
    .single();
  if (error) {
    return {
      error: error.message.startsWith('You are commenting too fast')
        ? error.message
        : "Your comment wasn't sent. Please try again.",
    };
  }
  patch(media, (s) => ({ ...s, comments: s.comments + 1 }));
  if (media.artistId !== userId) notifyOther(supabase, 'comment', (data as { id: string }).id);
  return {};
}

export async function removeComment(media: MediaRef, id: string): Promise<{ error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: FAILED };
  const { error } = await supabase.from('media_comments').delete().eq('id', id);
  if (error) return { error: FAILED };
  patch(media, (s) => ({ ...s, comments: Math.max(0, s.comments - 1) }));
  return {};
}
