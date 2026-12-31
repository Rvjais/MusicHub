import { VideoView, useVideoPlayer, type VideoPlayer } from 'expo-video';
import { Minus, Pause, Play, Plus, X } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
  type GestureResponderEvent,
  type ViewProps,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { GlassPressable, ScreenBackground } from '@/components/glass';
import { InkIcon } from '@/components/InkIcon';
import { useCoversApp } from '@/lib/calls/covering';
import { formatDuration } from '@/lib/calls/format';
import { tr } from '@/lib/i18n';
import { forgetReel, prepareReel, readFrames } from '@/lib/reelVideo';
import {
  MAX_REEL_SECONDS,
  MIN_REEL_SECONDS,
  firstPart,
  moveEnd,
  movePart,
  moveStart,
  type Part,
} from '@/lib/trim';

const FRAMES = 8;
const HANDLE = 20;
const STRIP_HEIGHT = 56;

type Grip = 'start' | 'end' | 'part';

function seek(player: VideoPlayer, seconds: number): void {
  player.currentTime = seconds;
}

/** Title and trimming, between choosing a video and uploading it. */
export function ReelEditor({
  uri,
  pickedSeconds,
  onUpload,
  onClose,
}: {
  uri: string;
  /** The length the gallery reported, or 0. */
  pickedSeconds: number;
  onUpload: (file: string, title: string) => Promise<{ error?: string }>;
  onClose: () => void;
}) {
  useCoversApp(true);
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState(pickedSeconds);
  const [part, setPart] = useState<Part>(() => firstPart(pickedSeconds));
  const [playing, setPlaying] = useState(true);
  const [stripWidth, setStripWidth] = useState(0);
  const [frames, setFrames] = useState<Record<number, string>>({});
  const [work, setWork] = useState<{ step: 'video' | 'upload'; percent: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = true;
    instance.timeUpdateEventInterval = 0.1;
    instance.play();
  });

  // What the player's events need to know right now.
  const live = useRef({ part, duration, playing });
  useEffect(() => {
    live.current = { part, duration, playing };
  }, [part, duration, playing]);

  useEffect(() => {
    const status = player.addListener('statusChange', ({ status: now }) => {
      if (now === 'error') setError("This video can't be opened. Please choose another one.");
      const length = player.duration;
      if (now !== 'readyToPlay' || !Number.isFinite(length) || length <= 0) return;
      if (live.current.duration > 0) return;
      setDuration(length);
      setPart(firstPart(length));
    });
    const time = player.addListener('timeUpdate', ({ currentTime }) => {
      const { part: chosen, playing: on } = live.current;
      if (on && chosen.end > 0 && (currentTime >= chosen.end || currentTime < chosen.start - 0.5)) {
        seek(player, chosen.start);
      }
    });
    return () => {
      status.remove();
      time.remove();
    };
  }, [player]);

  useEffect(() => {
    if (duration <= 0) return;
    let active = true;
    const times = Array.from({ length: FRAMES }, (_, i) => ((i + 0.5) * duration) / FRAMES);
    void readFrames(uri, times, () => active, (index, picture) =>
      setFrames((old) => ({ ...old, [index]: picture }))
    );
    return () => {
      active = false;
    };
  }, [uri, duration]);

  const show = (next: Part, at: number) => {
    setPart(next);
    player.pause();
    // The last frame itself is often past the end of the file.
    seek(player, Math.max(0, Math.min(at, duration - 0.1)));
  };

  const play = (from: Part) => {
    seek(player, from.start);
    player.play();
    setPlaying(true);
  };

  const dragTo = (grip: Grip, from: Part, dx: number) => {
    const width = stripWidth - 2 * HANDLE;
    if (width <= 0 || duration <= 0 || work) return;
    setPlaying(false);
    const by = (dx / width) * duration;
    if (grip === 'start') {
      const next = moveStart(from, from.start + by);
      show(next, next.start);
    } else if (grip === 'end') {
      const next = moveEnd(from, from.end + by, duration);
      show(next, next.end);
    } else {
      const next = movePart(from, by, duration);
      show(next, next.start);
    }
  };
  const drop = () => {
    if (!work) play(part);
  };

  const togglePlay = () => {
    if (playing) {
      player.pause();
      setPlaying(false);
    } else play(part);
  };

  const nudge = (grip: 'start' | 'end', by: number) => {
    const next =
      grip === 'start'
        ? moveStart(part, part.start + by)
        : moveEnd(part, part.end + by, duration);
    setPlaying(false);
    show(next, grip === 'start' ? next.start : next.end);
  };

  const upload = async () => {
    const name = title.trim();
    if (!name) {
      setError('Write a title for your reel first.');
      return;
    }
    setError(null);
    player.pause();
    setPlaying(false);
    setWork({ step: 'video', percent: 0 });
    let file: string;
    try {
      file = await prepareReel(uri, part.start, part.end, (percent) =>
        setWork({ step: 'video', percent })
      );
    } catch {
      setWork(null);
      setError(
        Platform.OS === 'web'
          ? "This browser can't prepare this video. Use the latest Chrome or the Android app."
          : "This video couldn't be prepared. Please choose another one."
      );
      return;
    }
    setWork({ step: 'upload', percent: 0 });
    const res = await onUpload(file, name);
    forgetReel(file);
    if (res.error) {
      setWork(null);
      setError(res.error);
    }
  };

  const close = () => {
    if (!work) onClose();
  };

  const track = Math.max(0, stripWidth - 2 * HANDLE);
  const at = (seconds: number) => (duration > 0 ? (seconds / duration) * track : 0);
  const tooShort = duration > 0 && duration < MIN_REEL_SECONDS;
  const ready = duration > 0 && !tooShort && !work;

  return (
    <Modal visible animationType="slide" onRequestClose={close}>
      <SafeAreaProvider>
        <ScreenBackground>
          <SafeAreaView style={{ flex: 1 }}>
            <View className="flex-1 w-full self-center px-4 pb-4" style={{ maxWidth: 560 }}>
              <View className="flex-row items-center justify-between py-3">
                <Text className="font-display text-lg font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                  {tr('New reel')}
                </Text>
                <Pressable
                  onPress={close}
                  disabled={Boolean(work)}
                  accessibilityRole="button"
                  accessibilityLabel={tr('Close')}
                  className="h-10 w-10 rounded-full bg-white dark:bg-[#2D2428] border border-[#ECE3E6] dark:border-white/10 items-center justify-center"
                  style={{ opacity: work ? 0.4 : 1 }}
                >
                  <InkIcon icon={X} size={17} />
                </Pressable>
              </View>

              <Text className="mb-1.5 text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]">
                {tr('Reel title')}
              </Text>
              <TextInput
                value={title}
                onChangeText={(text) => {
                  setTitle(text);
                  if (error) setError(null);
                }}
                editable={!work}
                maxLength={80}
                placeholder={tr('For example: Bhangra night in Ludhiana')}
                placeholderTextColor="#A89BA1"
                accessibilityLabel={tr('Reel title')}
                className="mb-3 rounded-2xl border border-[#ECE3E6] dark:border-white/10 bg-white dark:bg-white/[0.07] px-4 py-3 text-sm text-[#1C1418] dark:text-[#F7F1F3]"
              />

              <Pressable
                onPress={togglePlay}
                disabled={!ready}
                accessibilityRole="button"
                accessibilityLabel={playing ? tr('Pause') : tr('Play')}
                className="flex-1 rounded-3xl overflow-hidden bg-[#150F12]"
                style={{ minHeight: 90 }}
              >
                <VideoView
                  player={player}
                  style={{ position: 'absolute', width: '100%', height: '100%' }}
                  contentFit="contain"
                  nativeControls={false}
                  playsInline
                />
                <View
                  pointerEvents="none"
                  className="absolute bottom-3 left-3 h-9 w-9 rounded-full bg-black/60 items-center justify-center"
                >
                  {playing ? (
                    <Pause size={15} color="#FFFFFF" />
                  ) : (
                    <Play size={15} color="#FFFFFF" fill="#FFFFFF" />
                  )}
                </View>
              </Pressable>

              <View className="mt-3 flex-row items-center justify-between">
                <Text className="text-xs font-bold text-[#1C1418] dark:text-[#F7F1F3]">
                  {tr('Trim')}
                </Text>
                <Text className="text-xs font-bold text-[#E11D48] dark:text-[#FF8FA5]">
                  {tr(
                    '{0} selected, 1 minute at most',
                    formatDuration(Math.round(part.end - part.start) * 1000)
                  )}
                </Text>
              </View>

              <View
                className="mt-2 rounded-xl overflow-hidden bg-[#2D2428]"
                style={{ height: STRIP_HEIGHT }}
                onLayout={(e) => setStripWidth(e.nativeEvent.layout.width)}
              >
                <View
                  className="absolute top-0 bottom-0 flex-row"
                  style={{ left: HANDLE, right: HANDLE }}
                  pointerEvents="none"
                >
                  {Array.from({ length: FRAMES }, (_, i) => (
                    <View key={i} style={{ flex: 1 }}>
                      {frames[i] && (
                        <Image
                          source={{ uri: frames[i] }}
                          style={{ width: '100%', height: STRIP_HEIGHT }}
                          resizeMode="cover"
                        />
                      )}
                    </View>
                  ))}
                </View>
                {/* What is cut off */}
                <View
                  pointerEvents="none"
                  className="absolute top-0 bottom-0 left-0 bg-black/60"
                  style={{ width: HANDLE + at(part.start) }}
                />
                <View
                  pointerEvents="none"
                  className="absolute top-0 bottom-0 right-0 bg-black/60"
                  style={{ width: HANDLE + track - at(part.end) }}
                />
                <Draggable
                  part={part}
                  onDrag={(from, dx) => dragTo('part', from, dx)}
                  onDrop={drop}
                  accessibilityLabel={tr('Move the selected part')}
                  className="absolute top-0 bottom-0 border-y-[3px] border-[#E11D48]"
                  style={{ left: HANDLE + at(part.start), width: at(part.end) - at(part.start) }}
                />
                {(['start', 'end'] as const).map((grip) => (
                  <Draggable
                    key={grip}
                    part={part}
                    onDrag={(from, dx) => dragTo(grip, from, dx)}
                    onDrop={drop}
                    accessibilityLabel={grip === 'start' ? tr('Start') : tr('End')}
                    hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
                    className={`absolute top-0 bottom-0 bg-[#E11D48] items-center justify-center ${
                      grip === 'start' ? 'rounded-l-xl' : 'rounded-r-xl'
                    }`}
                    style={{
                      width: HANDLE,
                      left: grip === 'start' ? at(part.start) : HANDLE + at(part.end),
                    }}
                  >
                    <View className="h-5 w-[3px] rounded-full bg-white" />
                  </Draggable>
                ))}
              </View>

              <View className="mt-2.5 flex-row justify-between">
                {(['start', 'end'] as const).map((grip) => (
                  <View key={grip} className="flex-row items-center gap-1.5">
                    <NudgeButton
                      icon={Minus}
                      label={grip === 'start' ? tr('Start 1 second earlier') : tr('End 1 second earlier')}
                      disabled={!ready}
                      onPress={() => nudge(grip, -1)}
                    />
                    <View className="items-center" style={{ minWidth: 48 }}>
                      <Text className="text-[11px] text-[#786C72] dark:text-[#A89BA1]">
                        {grip === 'start' ? tr('Start') : tr('End')}
                      </Text>
                      <Text className="text-xs font-extrabold text-[#1C1418] dark:text-[#F7F1F3]">
                        {formatDuration(Math.round(part[grip]) * 1000)}
                      </Text>
                    </View>
                    <NudgeButton
                      icon={Plus}
                      label={grip === 'start' ? tr('Start 1 second later') : tr('End 1 second later')}
                      disabled={!ready}
                      onPress={() => nudge(grip, 1)}
                    />
                  </View>
                ))}
              </View>

              {(error || tooShort) && (
                <Text
                  accessibilityLiveRegion="polite"
                  className="mt-2.5 text-xs font-bold text-[#C2390A] dark:text-[#FFAE8C]"
                >
                  {tooShort ? tr('This video is too short.') : tr(error ?? '')}
                </Text>
              )}

              <GlassPressable
                onPress={() => void upload()}
                disabled={!ready}
                accessibilityRole="button"
                className="mt-3.5 rounded-full bg-[#E11D48] py-3.5 items-center active:opacity-85"
                style={{ opacity: ready ? 1 : 0.6 }}
              >
                <Text className="text-sm font-bold text-white">
                  {work?.step === 'video'
                    ? tr('Preparing video {0}%', work.percent)
                    : work
                      ? tr('Uploading...')
                      : tr('Upload reel')}
                </Text>
              </GlassPressable>
              <Text className="mt-2 text-center text-[11px] text-[#786C72] dark:text-[#A89BA1]">
                {tr('Reels are saved in 720p, at most {0} seconds.', MAX_REEL_SECONDS)}
              </Text>
            </View>
          </SafeAreaView>
        </ScreenBackground>
      </SafeAreaProvider>
    </Modal>
  );
}

/** Stops the browser from scrolling or selecting while a handle is dragged. */
const noBrowserDrag =
  Platform.OS === 'web'
    ? ({ touchAction: 'none', userSelect: 'none', cursor: 'grab' } as object)
    : null;

/** Follows a finger or the mouse, from where the part was when it was grabbed. */
function Draggable({
  part,
  onDrag,
  onDrop,
  style,
  ...rest
}: ViewProps & {
  part: Part;
  onDrag: (from: Part, dx: number) => void;
  onDrop: () => void;
}) {
  const grabbed = useRef({ x: 0, part });
  return (
    <View
      {...rest}
      style={[style, noBrowserDrag]}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(event: GestureResponderEvent) => {
        grabbed.current = { x: event.nativeEvent.pageX, part };
      }}
      onResponderMove={(event: GestureResponderEvent) =>
        onDrag(grabbed.current.part, event.nativeEvent.pageX - grabbed.current.x)
      }
      onResponderRelease={onDrop}
      onResponderTerminate={onDrop}
    />
  );
}

function NudgeButton({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: typeof Plus;
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="h-9 w-9 rounded-full border border-[#ECE3E6] dark:border-white/15 bg-white dark:bg-[#2D2428] items-center justify-center active:opacity-75"
    >
      <InkIcon icon={icon} size={14} />
    </Pressable>
  );
}
