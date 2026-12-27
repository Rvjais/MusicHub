import { useEffect, useState } from 'react';
import {
  MAX_IMAGE_UPLOAD_BYTES,
  MAX_VIDEO_UPLOAD_BYTES,
  type VerificationRequest,
} from '@showwale/shared';
import { readValidatedUploadBuffer } from '@/lib/mediaHelpers';
import { notifyOther } from '@/lib/push/notify';
import { getSupabaseClient } from '@/lib/supabase';
import { tr } from '@/lib/i18n';

const BUCKET = 'verification';
const OFFLINE = 'Could not reach the server. Please try again.';

export interface PickedFile {
  uri: string;
  mimeType: string;
}

/** The artist's latest request, or null. */
export async function loadMyVerification(artistId: string): Promise<VerificationRequest | null> {
  const { data } =
    (await getSupabaseClient()
      ?.from('verification_requests')
      .select('*')
      .eq('artist_id', artistId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()) ?? {};
  return (data as VerificationRequest | null | undefined) ?? null;
}

export async function sendVerification(
  artistId: string,
  id: PickedFile,
  video: PickedFile
): Promise<{ error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: OFFLINE };
  const bucket = supabase.storage.from(BUCKET);
  const uploaded: string[] = [];

  const upload = async (file: PickedFile, name: string, maxBytes: number) => {
    const read = await readValidatedUploadBuffer(file.uri, maxBytes);
    if (!read.buffer) return read.error ?? tr('Could not read the file.');
    const ext = file.mimeType.split('/')[1]?.replace('quicktime', 'mov') ?? 'bin';
    const path = `${artistId}/${Date.now()}-${name}.${ext}`;
    const { error } = await bucket.upload(path, read.buffer, { contentType: file.mimeType });
    if (error) return error.message;
    uploaded.push(path);
    return null;
  };

  const failed =
    (await upload(id, 'id', MAX_IMAGE_UPLOAD_BYTES)) ??
    (await upload(video, 'video', MAX_VIDEO_UPLOAD_BYTES));
  if (!failed) {
    const { data, error } = await supabase.rpc('request_verification', {
      p_id_path: uploaded[0],
      p_video_path: uploaded[1],
    });
    if (!error) {
      notifyOther(supabase, 'verification', data as string);
      return {};
    }
    if (uploaded.length) await bucket.remove(uploaded);
    return { error: error.message };
  }
  // Don't leave a photo of someone's ID behind when the rest didn't arrive.
  if (uploaded.length) await bucket.remove(uploaded);
  return { error: failed };
}

/** Whether this account checks artists. The server decides; this only shows the link. */
export function useIsAdmin(userId: string | undefined): boolean {
  const [adminId, setAdminId] = useState<string | null>(null);
  useEffect(() => {
    if (!userId) return;
    let mounted = true;
    void getSupabaseClient()
      ?.rpc('is_app_admin')
      .then(({ data }) => {
        if (mounted) setAdminId(data === true ? userId : null);
      });
    return () => {
      mounted = false;
    };
  }, [userId]);
  return userId !== undefined && adminId === userId;
}

export async function loadPendingVerifications(): Promise<{
  requests: VerificationRequest[];
  error?: string;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) return { requests: [], error: OFFLINE };
  const { data, error } = await supabase
    .from('verification_requests')
    .select('*')
    .eq('status', 'pending')
    .order('created_at');
  if (error) return { requests: [], error: error.message };
  return { requests: data as VerificationRequest[] };
}

/** Links to the private files that stop working after ten minutes. */
export async function openVerificationFiles(
  request: VerificationRequest
): Promise<{ idUrl?: string; videoUrl?: string }> {
  const bucket = getSupabaseClient()?.storage.from(BUCKET);
  const [id, video] = await Promise.all(
    [request.id_path, request.video_path].map((path) => bucket?.createSignedUrl(path, 600))
  );
  return { idUrl: id?.data?.signedUrl, videoUrl: video?.data?.signedUrl };
}

export async function answerVerification(
  request: VerificationRequest,
  approve: boolean,
  reason: string
): Promise<{ error?: string; filesLeft?: boolean }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: OFFLINE };
  const { error } = await supabase.rpc('review_verification', {
    p_request: request.id,
    p_approve: approve,
    p_reason: reason.trim() || null,
  });
  if (error) return { error: error.message };
  notifyOther(supabase, 'verification', request.id);
  const { error: removeError } = await supabase.storage
    .from(BUCKET)
    .remove([request.id_path, request.video_path]);
  return { filesLeft: Boolean(removeError) };
}
