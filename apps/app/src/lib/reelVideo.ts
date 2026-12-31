import * as VideoThumbnails from 'expo-video-thumbnails';
import { ReelTrim } from '../../modules/reel-trim';

/** Cuts out the chosen part and makes it 720p at most. Browsers: reelVideo.web.ts. */
export async function prepareReel(
  uri: string,
  start: number,
  end: number,
  onProgress: (percent: number) => void
): Promise<string> {
  if (!ReelTrim) throw new Error('unsupported');
  const listener = ReelTrim.addListener('onProgress', ({ percent }) => onProgress(percent));
  try {
    return await ReelTrim.trim(uri, Math.round(start * 1000), Math.round(end * 1000));
  } finally {
    listener.remove();
  }
}

/** Small pictures from the video, handed over one by one. Stops when `active` says so. */
export async function readFrames(
  uri: string,
  times: number[],
  active: () => boolean,
  onFrame: (index: number, picture: string) => void
): Promise<void> {
  for (const [index, time] of times.entries()) {
    if (!active()) return;
    const frame = await VideoThumbnails.getThumbnailAsync(uri, {
      time: Math.round(time * 1000),
      quality: 0.2,
    }).catch(() => null);
    if (frame && active()) onFrame(index, frame.uri);
  }
}

/** Phones clear their own temporary files. */
export function forgetReel(_uri: string): void {}
