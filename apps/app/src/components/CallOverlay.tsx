import { LinearGradient } from 'expo-linear-gradient';
import { ChevronLeft, Mic, MicOff, Phone, PhoneOff, Volume2, type LucideIcon } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Image, Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getInitials } from '@showwale/shared';
import { GlassPressable } from '@/components/glass';
import { useCalls, type CallView } from '@/context/CallContext';
import { useAppCovered } from '@/lib/calls/covering';
import { formatDuration } from '@/lib/calls/format';
import { canSwitchSpeaker } from '@/lib/calls/audio';
import { isPhoneLocked } from '@/lib/push';
import { shadow } from '@/theme/glass';
import { tr } from '@/lib/i18n';

const HEADER_HEIGHT = 64;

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
      return tr('MehfilAdda voice call');
    case 'outgoing':
      return view.ringing ? tr('Ringing...') : tr('Calling...');
    case 'connecting':
      return tr('Connecting...');
    case 'reconnecting':
      return tr('Reconnecting...');
    case 'ended':
      return view.note ?? tr('Call ended');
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
        accessibilityLabel={tr(label)}
        className={`h-16 w-16 rounded-full items-center justify-center active:opacity-85 ${fill}`}
      >
        <Icon size={26} color={tone === 'plain' && on ? '#1C1418' : '#FFFFFF'} />
      </Button>
      <Text className="text-xs font-semibold text-white/80">{tr(label)}</Text>
    </View>
  );
}

function CallScreenBody({ view, onBack }: { view: CallView; onBack: () => void }) {
  const { answer, hangUp, toggleMute, toggleLoud } = useCalls();
  const status = useStatusText(view);
  const { person, phase } = view;
  const talking = phase === 'connecting' || phase === 'active' || phase === 'reconnecting';

  return (
    <LinearGradient colors={['#4A1526', '#2A1019', '#16090E']} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <View className="flex-1 w-full self-center px-6 py-8" style={{ maxWidth: 460 }}>
          <View className="h-11 flex-row">
            {phase !== 'ended' && !isPhoneLocked() && (
              <Pressable
                onPress={onBack}
                accessibilityRole="button"
                accessibilityLabel={tr('Back to the app')}
                className="h-11 flex-row items-center gap-1 rounded-full bg-white/15 pl-2.5 pr-4 active:opacity-80"
              >
                <ChevronLeft size={20} color="#FFFFFF" />
                <Text className="text-xs font-bold text-white">{tr('Back')}</Text>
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
              {tr(status)}
            </Text>
            {view.note && phase !== 'ended' ? (
              <Text className="mt-4 text-center text-sm leading-5 text-[#FFC9D3]">
                {tr(view.note)}
              </Text>
            ) : null}
          </View>

          <View className="flex-row justify-evenly" style={{ minHeight: 92 }}>
            {phase === 'incoming' && (
              <>
                <RoundButton icon={PhoneOff} label={tr('Decline')} tone="end" onPress={() => void hangUp()} />
                <RoundButton icon={Phone} label={tr('Answer')} tone="answer" onPress={() => void answer()} />
              </>
            )}
            {(phase === 'outgoing' || talking) && (
              <>
                <RoundButton
                  icon={view.muted ? MicOff : Mic}
                  label={view.muted ? tr('Unmute') : tr('Mute')}
                  on={view.muted}
                  onPress={toggleMute}
                />
                {canSwitchSpeaker && (
                  <RoundButton icon={Volume2} label={tr('Speaker')} on={view.loud} onPress={toggleLoud} />
                )}
                <RoundButton icon={PhoneOff} label={tr('End')} tone="end" onPress={() => void hangUp()} />
              </>
            )}
          </View>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

function SmallButton({
  icon: Icon,
  label,
  className,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  className: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={tr(label)}
      className={`rounded-full items-center justify-center active:opacity-80 ${className}`}
    >
      <Icon size={16} color="#FFFFFF" />
    </Pressable>
  );
}

/** Someone is calling while the app is in use. Stays until answered or declined. */
function IncomingPopup({ view, onOpen }: { view: CallView; onOpen: () => void }) {
  const { answer, hangUp } = useCalls();
  const status = useStatusText(view);
  const { person } = view;
  return (
    <View
      className="mt-2 self-center flex-row items-center gap-3 rounded-3xl border border-white/15 bg-[#2A1019] p-3"
      style={{ ...shadow.md, width: '94%', maxWidth: 440 }}
    >
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={tr('{0} is calling. Open the call screen', person.name)}
        className="flex-1 flex-row items-center gap-3 active:opacity-80"
      >
        <View className="h-12 w-12 rounded-full overflow-hidden bg-[#E11D48]/40 items-center justify-center">
          {person.avatar ? (
            <Image
              source={{ uri: person.avatar }}
              style={{ width: 48, height: 48 }}
              resizeMode="cover"
            />
          ) : (
            <Text className="text-sm font-extrabold text-white">{getInitials(person.name)}</Text>
          )}
        </View>
        <View className="flex-1" accessibilityLiveRegion="assertive">
          <Text className="text-sm font-extrabold text-white" numberOfLines={1}>
            {person.name}
          </Text>
          <Text className="mt-0.5 text-xs text-white/75" numberOfLines={1}>
            {tr(status)}
          </Text>
        </View>
      </Pressable>
      <SmallButton
        icon={PhoneOff}
        label={tr('Decline')}
        className="h-11 w-11 bg-[#E11D48]"
        onPress={() => void hangUp()}
      />
      <SmallButton
        icon={Phone}
        label={tr('Answer')}
        className="h-11 w-11 bg-[#10B981]"
        onPress={() => void answer()}
      />
    </View>
  );
}

/** The small bar left on top while the person uses the rest of the app. */
function CallBar({ view, onOpen }: { view: CallView; onOpen: () => void }) {
  const { hangUp, toggleMute } = useCalls();
  const status = useStatusText(view);
  const ended = view.phase === 'ended';
  return (
    <View
      className={`mt-2 mx-4 self-center flex-row items-center gap-2 rounded-full pl-4 pr-2 py-2 ${
        ended ? 'bg-[#594E54]' : 'bg-[#047857]'
      }`}
    >
      <Pressable
        onPress={onOpen}
        disabled={ended}
        accessibilityRole="button"
        accessibilityLabel={tr('Return to your call with {0}', view.person.name)}
        className="h-9 flex-row items-center gap-2.5 pr-1 shrink"
      >
        <Phone size={15} color="#FFFFFF" />
        <Text className="text-xs font-bold text-white shrink" numberOfLines={1}>
          {view.person.name} · {tr(status)}
        </Text>
      </Pressable>
      {!ended && (
        <>
          <SmallButton
            icon={view.muted ? MicOff : Mic}
            label={view.muted ? tr('Unmute') : tr('Mute')}
            className={`h-9 w-9 ${view.muted ? 'bg-[#1C1418]' : 'bg-white/20'}`}
            onPress={toggleMute}
          />
          <SmallButton
            icon={PhoneOff}
            label={tr('End call')}
            className="h-9 w-9 bg-[#E11D48]"
            onPress={() => void hangUp()}
          />
        </>
      )}
    </View>
  );
}

export function CallOverlay() {
  const { view, setExpanded } = useCalls();
  const covered = useAppCovered();
  const incoming = view?.phase === 'incoming';

  // The pop-up would be hidden behind an open form.
  useEffect(() => {
    if (incoming && covered) setExpanded(true);
  }, [incoming, covered, setExpanded]);

  if (!view) return null;
  if (view.expanded) {
    const goBack = () => setExpanded(false);
    return (
      <Modal visible animationType="fade" statusBarTranslucent onRequestClose={goBack}>
        <CallScreenBody view={view} onBack={goBack} />
      </Modal>
    );
  }
  const Small = incoming ? IncomingPopup : CallBar;
  // Sits under the page header, so its back and menu buttons stay usable.
  return (
    <SafeAreaView
      edges={['top']}
      pointerEvents="box-none"
      style={{ position: 'absolute', top: HEADER_HEIGHT, left: 0, right: 0, zIndex: 60 }}
    >
      <Small view={view} onOpen={() => setExpanded(true)} />
    </SafeAreaView>
  );
}
