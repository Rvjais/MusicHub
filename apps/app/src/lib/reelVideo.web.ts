const MAX_SHORT_SIDE = 720;
const BITRATE = 4_000_000;

/** Cuts out the chosen part and makes it 720p at most, inside the browser. */
export async function prepareReel(
  uri: string,
  start: number,
  end: number,
  onProgress: (percent: number) => void
): Promise<string> {
  // Large, and only needed by artists who upload from a browser.
  const {
    ALL_FORMATS,
    BlobSource,
    BufferTarget,
    Conversion,
    Input,
    Mp4OutputFormat,
    Output,
    Quality,
    canEncodeAudio,
  } = await import('mediabunny');
  const source = await (await fetch(uri)).blob();
  const input = new Input({ source: new BlobSource(source), formats: ALL_FORMATS });
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const track = await input.getPrimaryVideoTrack();
  if (!track) throw new Error('unsupported');

  const width = await track.getDisplayWidth();
  const height = await track.getDisplayHeight();
  const shrink = Math.min(width, height) > MAX_SHORT_SIDE;
  const conversion = await Conversion.init({
    input,
    output,
    tracks: 'primary',
    video: {
      codec: 'avc',
      quality: new Quality({ bitrate: BITRATE }),
      // The other side follows from the video's shape.
      ...(shrink && (width >= height ? { height: MAX_SHORT_SIDE } : { width: MAX_SHORT_SIDE })),
    },
    // Every phone plays AAC. Some browsers can only write Opus.
    audio: { codec: (await canEncodeAudio('aac')) ? 'aac' : 'opus' },
    trim: { start, end },
    showWarnings: false,
  });
  // Never post a reel that silently lost its picture or sound.
  const lost = conversion.discardedTracks.some(({ reason }) => reason !== 'discarded_by_user');
  if (!conversion.isValid || lost) throw new Error('unsupported');
  conversion.onProgress = (progress) => onProgress(Math.round(progress * 100));
  await conversion.execute();
  if (!target.buffer) throw new Error('unsupported');
  return URL.createObjectURL(new Blob([target.buffer], { type: 'video/mp4' }));
}

/** Small pictures from the video, handed over one by one. Stops when `active` says so. */
export async function readFrames(
  uri: string,
  times: number[],
  active: () => boolean,
  onFrame: (index: number, picture: string) => void
): Promise<void> {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  const next = (event: 'loadeddata' | 'seeked') =>
    new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), 5000);
      video.addEventListener(event, () => (clearTimeout(timer), resolve()), { once: true });
    });
  try {
    const loaded = next('loadeddata');
    video.src = uri;
    await loaded;
    const canvas = document.createElement('canvas');
    canvas.height = 96;
    canvas.width = Math.max(1, Math.round((96 * video.videoWidth) / (video.videoHeight || 1)));
    for (const [index, time] of times.entries()) {
      if (!active()) break;
      const seeked = next('seeked');
      video.currentTime = time;
      await seeked;
      canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
      if (active()) onFrame(index, canvas.toDataURL('image/jpeg', 0.6));
    }
  } catch {
    // The strip stays plain; trimming still works.
  } finally {
    video.removeAttribute('src');
    video.load();
  }
}

export function forgetReel(uri: string): void {
  if (uri.startsWith('blob:')) URL.revokeObjectURL(uri);
}
