import { LinearGradient } from 'expo-linear-gradient';
import { Mic, MicOff, Minimize2, Phone, PhoneOff, Volume2, type LucideIcon } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Image, Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getInitials } from '@showwale/shared';
import { GlassPressable } from '@/components/glass';
import { useCalls, type CallView } from '@/context/CallContext';
import { formatDuration } from '@/lib/calls/format';
import { canSwitchSpeaker } from '@/lib/calls/audio';

function useStatusText(view: CallView): string {
  const [now, setNow] = useState(() => Date.now());
  const ticking = view.phase === 'active';
  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [ticking]);

  switch (view.phase) {
    case 'incoming':
      return 'MehfilAdda voice call';
    case 'outgoing':
      return 'Calling...';
    case 'connecting':
      return 'Connecting...';
    case 'reconnecting':
      return 'Reconnecting...';
    case 'ended':
      return view.note ?? 'Call ended';
    default:
      return formatDuration(Math.max(0, now - (view.since ?? now)));
  }
}

function RoundButton({
  icon: Icon,
  label,
  tone = 'plain',
  on = false,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  tone?: 'plain' | 'answer' | 'end';
  on?: boolean;
  onPress: () => void;
}) {
  const fill =
    tone === 'answer'
      ? 'bg-[#10B981]'
      : tone === 'end'
        ? 'bg-[#E11D48]'
        : on
          ? 'bg-white'
          : 'bg-white/15';
  // Glass is for coloured buttons; over this dark screen it would turn Mute pale.
  const Button = tone === 'plain' ? Pressable : GlassPressable;
  return (
    <View className="items-center gap-2" style={{ width: 88 }}>
      <Button
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        className={`h-16 w-16 rounded-full items-center justify-center active:opacity-85 ${fill}`}
      >
        <Icon size={26} color={tone === 'plain' && on ? '#1C1418' : '#FFFFFF'} />
      </Button>
      <Text className="text-xs font-semibold text-white/80">{label}</Text>
    </View>
  );
}

function CallScreenBody({ view, onMinimize }: { view: CallView; onMinimize: () => void }) {
  const { answer, hangUp, toggleMute, toggleLoud } = useCalls();
  const status = useStatusText(view);
  const { person, phase } = view;
  const talking = phase === 'connecting' || phase === 'active' || phase === 'reconnecting';

  return (
    <LinearGradient colors={['#4A1526', '#2A1019', '#16090E']} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <View className="flex-1 w-full self-center px-6 py-8" style={{ maxWidth: 460 }}>
          <View className="h-10 flex-row justify-end">
            {talking && (
              <Pressable
                onPress={onMinimize}
                accessibilityRole="button"
                accessibilityLabel="Use the app while talking"
                className="h-10 w-10 rounded-full bg-white/15 items-center justify-center active:opacity-80"
              >
                <Minimize2 size={18} color="#FFFFFF" />
              </Pressable>
            )}
          </View>

          <View className="flex-1 items-center justify-center">
            <View
              className="rounded-full overflow-hidden bg-[#E11D48]/30 border-2 border-white/25 items-center justify-center"
              style={{ width: 132, height: 132 }}
            >
              {person.avatar ? (
                <Image
                  source={{ uri: person.avatar }}
                  style={{ width: 132, height: 132 }}
                  resizeMode="cover"
                />
              ) : (
                <Text className="font-display text-4xl font-extrabold text-white">
                  {getInitials(person.name)}
                </Text>
              )}
            </View>
            <Text
              className="mt-6 font-display text-2xl font-extrabold text-white text-center"
              numberOfLines={2}
            >
              {person.name}
            </Text>
            <Text className="mt-2 text-sm font-medium text-white/75" accessibilityLiveRegion="polite">
              {status}
            </Text>
            {view.note && phase !== 'ended' ? (
              <Text className="mt-4 text-center text-sm leading-5 text-[#FFC9D3]">{view.note}</Text>
            ) : null}
          </View>

          <View className="flex-row justify-evenly" style={{ minHeight: 92 }}>
            {phase === 'incoming' && (
              <>
                <RoundButton icon={PhoneOff} label="Decline" tone="end" onPress={() => void hangUp()} />
                <RoundButton icon={Phone} label="Answer" tone="answer" onPress={() => void answer()} />
              </>
            )}
            {(phase === 'outgoing' || talking) && (
              <>
                <RoundButton
                  icon={view.muted ? MicOff : Mic}
                  label={view.muted ? 'Unmute' : 'Mute'}
                  on={view.muted}
                  onPress={toggleMute}
                />
                {canSwitchSpeaker && (
                  <RoundButton icon={Volume2} label="Speaker" on={view.loud} onPress={toggleLoud} />
                )}
                <RoundButton icon={PhoneOff} label="End" tone="end" onPress={() => void hangUp()} />
              </>
            )}
          </View>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

/** The small bar left on top while the person uses the rest of the app. */
function CallBar({ view, onOpen }: { view: CallView; onOpen: () => void }) {
  const { hangUp } = useCalls();
  const status = useStatusText(view);
  return (
    <SafeAreaView
      edges={['top']}
      pointerEvents="box-none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 60 }}
    >
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`Return to your call with ${view.person.name}`}
        className="mt-2 mx-4 self-center flex-row items-center gap-3 rounded-full bg-[#10B981] pl-4 pr-2 py-2"
      >
        <Phone size={15} color="#FFFFFF" />
        <Text className="text-xs font-bold text-white" numberOfLines={1} style={{ maxWidth: 190 }}>
          {view.person.name} · {status}
        </Text>
        <Pressable
          onPress={() => void hangUp()}
          accessibilityRole="button"
          accessibilityLabel="End call"
          className="h-8 w-8 rounded-full bg-[#E11D48] items-center justify-center"
        >
          <PhoneOff size={14} color="#FFFFFF" />
        </Pressable>
      </Pressable>
    </SafeAreaView>
  );
}

export function CallOverlay() {
  const { view } = useCalls();
  // Minimising lasts for that call only.
  const [minimized, setMinimized] = useState<number | null>(null);
  if (!view) return null;

  const small = view.since !== null && minimized === view.since && view.phase !== 'ended';
  if (small) return <CallBar view={view} onOpen={() => setMinimized(null)} />;
  return (
    <Modal visible animationType="fade" statusBarTranslucent onRequestClose={() => {}}>
      <CallScreenBody view={view} onMinimize={() => setMinimized(view.since)} />
    </Modal>
  );
}
