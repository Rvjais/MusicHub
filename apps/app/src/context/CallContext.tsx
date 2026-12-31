import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { router } from 'expo-router';
import { AppState, Platform } from 'react-native';
import type { Call } from '@showwale/shared';
import { useShowWale } from '@/context/ShowWaleContext';
import {
  setLoudspeaker,
  startCallAudio,
  startRingback,
  startRingtone,
  stopCallAudio,
  stopRingback,
  stopRingtone,
} from '@/lib/calls/audio';
import { VoicePeer } from '@/lib/calls/peer';
import { callsSupported, closeStream, openMicrophone } from '@/lib/calls/webrtc';
import { isPhoneLocked, isScreenOff, leaveLockScreen, listenForNotificationTaps } from '@/lib/push';
import {
  clearIncomingCall,
  clearOngoingCall,
  hideIncomingCall,
  showIncomingCall,
  showOngoingCall,
} from '@/lib/push/callAlerts';
import { notifyOther } from '@/lib/push/notify';
import { onPendingAction, takePendingAction } from '@/lib/push/pending';
import { getSupabaseClient } from '@/lib/supabase';

const RING_MS = 40_000;
/** How long to keep trying a phone that hasn't started ringing. */
const REACH_MS = 60_000;
const CONNECT_MS = 30_000;
const CHECK_MS = 5_000;
const MAX_CALLS_KEPT = 200;
/** A call found this soon after opening the app is probably why it was opened. */
const JUST_OPENED_MS = 6_000;

const MIC_HELP =
  Platform.OS === 'web'
    ? 'Allow the microphone for this site in your browser, then try again.'
    : 'Allow the microphone for MehfilAdda in your phone settings, then try again.';

export interface Person {
  id: string;
  name: string;
  avatar: string | null;
}

export type CallPhase =
  | 'outgoing'
  | 'incoming'
  | 'connecting'
  | 'active'
  | 'reconnecting'
  | 'ended';

export interface CallView {
  phase: CallPhase;
  /** Outgoing: their phone is online and ringing. */
  ringing: boolean;
  /** Full call screen, or the small pop-up that leaves the app usable. */
  expanded: boolean;
  person: Person;
  /** When the two sides first heard each other. */
  since: number | null;
  muted: boolean;
  loud: boolean;
  /** Shown under the name, e.g. why the call ended. */
  note: string | null;
}

/** Everything about the current call that isn't drawn on screen. */
interface Session {
  call: Call | null;
  isCaller: boolean;
  answering: boolean;
  /** Caller: the other phone has reported that it rings. */
  ringing: boolean;
  microphone: MediaStream | null;
  peer: VoicePeer | null;
  ringTimer?: ReturnType<typeof setTimeout>;
  connectTimer?: ReturnType<typeof setTimeout>;
  checkTimer?: ReturnType<typeof setInterval>;
}

interface CallContextValue {
  view: CallView | null;
  calls: Call[];
  /** False until the calls made before the app opened have been loaded. */
  callsLoaded: boolean;
  findPerson: (id: string) => Promise<Person>;
  blockedIds: string[];
  startCall: (person: Person) => Promise<{ error?: string }>;
  answer: () => Promise<void>;
  hangUp: () => Promise<void>;
  toggleMute: () => void;
  toggleLoud: () => void;
  setExpanded: (expanded: boolean) => void;
  setBlocked: (peerId: string, blocked: boolean) => Promise<{ error?: string }>;
}

const CallContext = createContext<CallContextValue | undefined>(undefined);

const isLive = (call: Call) => call.status === 'ringing' || call.status === 'accepted';

export function CallProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => getSupabaseClient(), []);
  const { profile, artists, conversations, bookings } = useShowWale();
  const userId = profile?.id ?? null;

  const [view, setView] = useState<CallView | null>(null);
  const [calls, setCalls] = useState<Call[]>([]);
  const [callsLoaded, setCallsLoaded] = useState(false);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);

  const session = useRef<Session | null>(null);
  const openedAt = useRef(0);
  const endedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // One per open app or tab, so only the device that answered joins the call.
  const [deviceId] = useState(() => `${Date.now()}-${Math.random().toString(36).slice(2)}`);

  const patchView = useCallback(
    (patch: Partial<CallView>) => setView((prev) => (prev ? { ...prev, ...patch } : prev)),
    []
  );

  const findPerson = useCallback(
    async (id: string): Promise<Person> => {
      const artist = artists.find((a) => a.artist_id === id);
      if (artist) {
        return { id, name: artist.stage_name, avatar: artist.profile?.avatar_url ?? null };
      }
      const booking = bookings.find((b) => b.manager_id === id);
      const known =
        booking?.manager ??
        conversations.find((c) => c.peer.id === id && c.peer.full_name !== 'MehfilAdda Partner')
          ?.peer;
      if (known) return { id, name: known.full_name, avatar: known.avatar_url ?? null };
      const { data } =
        (await supabase
          ?.from('profiles')
          .select('full_name, avatar_url')
          .eq('id', id)
          .maybeSingle()) ?? {};
      return { id, name: data?.full_name ?? 'MehfilAdda', avatar: data?.avatar_url ?? null };
    },
    [supabase, artists, bookings, conversations]
  );

  const rememberCall = useCallback((call: Call) => {
    setCalls((prev) =>
      [call, ...prev.filter((c) => c.id !== call.id)]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, MAX_CALLS_KEPT)
    );
  }, []);

  /** Releases everything. With a note, the call screen says why for a moment. */
  const finish = useCallback((note: string | null) => {
    const current = session.current;
    if (!current) return;
    session.current = null;
    clearTimeout(current.ringTimer);
    clearTimeout(current.connectTimer);
    clearInterval(current.checkTimer);
    if (current.peer) current.peer.close();
    else if (current.microphone) closeStream(current.microphone);
    stopCallAudio();
    if (current.call) void clearIncomingCall(current.call.id).catch(() => {});
    void clearOngoingCall().catch(() => {});

    const close = () => {
      if (session.current) return;
      setView(null);
      leaveLockScreen();
    };
    if (!note) {
      close();
      return;
    }
    setView((prev) => (prev ? { ...prev, phase: 'ended', note } : prev));
    if (endedTimer.current) clearTimeout(endedTimer.current);
    endedTimer.current = setTimeout(close, 2500);
  }, []);

  const endOnServer = useCallback(
    async (call: Call, timedOut: boolean) => {
      if (!supabase) return;
      const { data: status } = await supabase.rpc('end_call', {
        p_call: call.id,
        p_timeout: timedOut,
      });
      if (!status) return;
      rememberCall({ ...call, status, ended_at: new Date().toISOString() });
      // It never connected: stop the other devices ringing.
      if (status !== 'ended') notifyOther(supabase, 'call_close', call.id);
    },
    [supabase, rememberCall]
  );

  const hangUp = useCallback(async () => {
    const current = session.current;
    if (!current) return;
    const { call } = current;
    finish(call?.status === 'accepted' || current.isCaller ? 'Call ended' : null);
    if (call) await endOnServer(call, false);
  }, [finish, endOnServer]);

  const giveUp = useCallback(
    (note: string | null, timedOut: boolean) => {
      const call = session.current?.call;
      finish(note);
      if (call) void endOnServer(call, timedOut);
    },
    [finish, endOnServer]
  );

  /** Both sides accepted; open the voice connection. */
  const connect = useCallback(
    (current: Session, person: Person) => {
      if (!supabase || !userId || !current.call || !current.microphone || current.peer) return;
      clearTimeout(current.ringTimer);
      stopRingtone();
      stopRingback();
      startCallAudio();
      patchView({ phase: 'connecting', note: null });
      void showOngoingCall(person.name).catch(() => {});

      // Failed retries must not extend the time allowed; only connecting does.
      const allow = (note: string) => {
        if (current.connectTimer) return;
        current.connectTimer = setTimeout(() => {
          if (session.current === current) giveUp(note, false);
        }, CONNECT_MS);
      };
      allow("Couldn't connect. Check your internet.");

      current.peer = new VoicePeer({
        supabase,
        callId: current.call.id,
        userId,
        isCaller: current.isCaller,
        microphone: current.microphone,
        onConnected: () => {
          clearTimeout(current.connectTimer);
          current.connectTimer = undefined;
          setView((prev) =>
            prev ? { ...prev, phase: 'active', since: prev.since ?? Date.now() } : prev
          );
        },
        onInterrupted: () => {
          patchView({ phase: 'reconnecting' });
          allow('Connection lost');
        },
      });
      current.peer.start().catch(() => {
        if (session.current === current) giveUp("Couldn't connect. Try again.", false);
      });
    },
    [supabase, userId, patchView, giveUp]
  );

  const personRef = useRef<Person | null>(null);

  const onCallChangeRef = useRef<(call: Call) => Promise<void>>(async () => {});

  /** Live updates can be lost on bad networks, so also look every few seconds. */
  const watch = useCallback(
    (current: Session) => {
      if (!supabase || !current.call) return;
      const callId = current.call.id;
      let ticks = 0;
      clearInterval(current.checkTimer);
      current.checkTimer = setInterval(() => {
        ticks += 1;
        if (current.call?.status === 'accepted') {
          void current.peer?.catchUp();
          if (ticks % 4 === 0) void supabase.rpc('call_heartbeat', { p_call: callId }).then();
        }
        void supabase
          .from('calls')
          .select('*')
          .eq('id', callId)
          .maybeSingle()
          .then(({ data }) => {
            if (data && session.current === current) void onCallChangeRef.current(data as Call);
          });
      }, CHECK_MS);
    },
    [supabase]
  );

  /** Every change to a call, however we hear about it, comes through here. */
  const onCallChange = useCallback(
    async (call: Call) => {
      rememberCall(call);
      const current = session.current;

      if (!current) {
        if (call.status !== 'ringing' || call.callee_id !== userId) return;
        const next: Session = {
          call,
          isCaller: false,
          answering: false,
          ringing: false,
          microphone: null,
          peer: null,
        };
        session.current = next;
        const person = await findPerson(call.caller_id);
        if (session.current !== next) return;
        personRef.current = person;
        if (endedTimer.current) clearTimeout(endedTimer.current);
        const onScreen = AppState.currentState === 'active';
        setView({
          phase: 'incoming',
          ringing: false,
          // Someone using the app gets a pop-up. Someone who opened it from the
          // ringing notification or the lock screen came for the call.
          expanded:
            Platform.OS !== 'web' &&
            (!onScreen || isPhoneLocked() || Date.now() - openedAt.current < JUST_OPENED_MS),
          person,
          since: null,
          muted: false,
          loud: false,
          note: null,
        });

        if (Platform.OS === 'web' || onScreen) startRingtone(call.id);
        // Opened while the notification was already ringing.
        if (Platform.OS !== 'web' && onScreen) void hideIncomingCall(call.id).catch(() => {});
        if (Platform.OS === 'web' || !onScreen) {
          void showIncomingCall({
            callId: call.id,
            callerId: person.id,
            callerName: person.name,
          }).catch(() => {});
        }
        void supabase?.rpc('call_ringing', { p_call: call.id }).then();
        watch(next);
        next.ringTimer = setTimeout(() => {
          if (session.current === next && !next.answering) giveUp(null, true);
        }, RING_MS + 5000);
        return;
      }

      if (current.call?.id !== call.id) return;
      // Late news must not undo a newer state.
      if (current.call.status === 'accepted' && call.status === 'ringing') return;
      current.call = call;

      if (call.status === 'accepted') {
        if (current.isCaller) {
          if (personRef.current) connect(current, personRef.current);
        } else if (call.answer_device !== deviceId) {
          finish('Answered on another device');
        }
        return;
      }
      if (isLive(call)) {
        if (current.isCaller && call.ringing_at && !current.ringing) {
          current.ringing = true;
          patchView({ ringing: true });
          startRingback();
          clearTimeout(current.ringTimer);
          current.ringTimer = setTimeout(() => {
            if (session.current === current) giveUp('No answer', true);
          }, RING_MS);
        }
        return;
      }
      if (current.isCaller && call.status === 'declined') finish('Call declined');
      else if (current.isCaller && call.status === 'missed') finish('No answer');
      else finish(call.status === 'ended' ? 'Call ended' : null);
    },
    [supabase, userId, deviceId, rememberCall, findPerson, watch, connect, finish, giveUp, patchView]
  );

  useEffect(() => {
    onCallChangeRef.current = onCallChange;
  }, [onCallChange]);

  const startCall = useCallback(
    async (person: Person) => {
      if (!supabase || !userId) return { error: 'Sign in to make calls.' };
      if (session.current) return { error: "You're already on a call." };
      if (!callsSupported) {
        return { error: "This browser can't make calls. Try Chrome, Edge or the Android app." };
      }

      const current: Session = {
        call: null,
        isCaller: true,
        answering: false,
        ringing: false,
        microphone: null,
        peer: null,
      };
      session.current = current;
      personRef.current = person;
      if (endedTimer.current) clearTimeout(endedTimer.current);
      setView({
        phase: 'outgoing',
        ringing: false,
        expanded: true,
        person,
        since: null,
        muted: false,
        loud: false,
        note: null,
      });

      let microphone: MediaStream;
      try {
        microphone = await openMicrophone();
      } catch {
        if (session.current === current) finish(null);
        return { error: MIC_HELP };
      }
      if (session.current !== current) {
        closeStream(microphone);
        return {};
      }
      current.microphone = microphone;

      const { data, error } = await supabase.rpc('start_call', { p_callee: person.id });
      const result = data as { call?: Call; error?: string } | null;
      if (session.current !== current) {
        // Hung up while the call was being placed.
        if (result?.call && !result.error) await endOnServer(result.call, false);
        return {};
      }
      if (error || !result) {
        finish(null);
        const missing = error?.code === 'PGRST202' || error?.code === '42883';
        return {
          error: missing
            ? "Calling isn't available yet."
            : "Couldn't start the call. Check your internet and try again.",
        };
      }
      if (result.call) rememberCall(result.call);
      if (result.error === 'busy') {
        // They get a missed call instead.
        if (result.call) notifyOther(supabase, 'call_close', result.call.id);
        finish('On another call');
        return {};
      }
      if (result.error || !result.call) {
        finish(null);
        if (result.error === 'too_many') {
          return { error: 'Too many calls in a short time. Try again in a few minutes.' };
        }
        if (result.error === 'already_in_call') {
          return { error: "You're already on a call on another device." };
        }
        // Between two artists only a block stands in the way.
        const bothArtists =
          profile?.role === 'artist' && artists.some((a) => a.artist_id === person.id);
        return {
          error: bothArtists
            ? "You can't call this artist right now."
            : 'You can call after you have both sent a message or share a booking.',
        };
      }

      current.call = result.call;
      notifyOther(supabase, 'call', result.call.id);
      watch(current);
      current.ringTimer = setTimeout(() => {
        if (session.current === current) {
          giveUp("Couldn't reach them. Their phone may be offline.", true);
        }
      }, REACH_MS);
      return {};
    },
    [supabase, userId, profile?.role, artists, finish, endOnServer, rememberCall, giveUp, watch]
  );

  const answer = useCallback(async () => {
    const current = session.current;
    const person = personRef.current;
    if (!supabase || !current?.call || !person || current.isCaller || current.answering) return;
    current.answering = true;
    patchView({ expanded: true });
    stopRingtone();
    void clearIncomingCall(current.call.id).catch(() => {});

    try {
      if (!callsSupported) throw new Error('unsupported');
      current.microphone = await openMicrophone();
    } catch {
      current.answering = false;
      if (session.current === current) patchView({ note: MIC_HELP });
      return;
    }
    if (session.current !== current) {
      closeStream(current.microphone);
      return;
    }

    const { data } = await supabase.rpc('answer_call', {
      p_call: current.call.id,
      p_device: deviceId,
    });
    if (session.current !== current) return;
    if (!data) {
      finish('This call has ended');
      return;
    }
    current.call = data as Call;
    rememberCall(current.call);
    // Stop this person's other devices ringing.
    notifyOther(supabase, 'call_close', current.call.id);
    watch(current);
    connect(current, person);
  }, [supabase, deviceId, patchView, finish, rememberCall, watch, connect]);

  const toggleMute = useCallback(() => {
    const track = session.current?.microphone?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    patchView({ muted: !track.enabled });
  }, [patchView]);

  const setExpanded = useCallback(
    (expanded: boolean) => {
      // On the lock screen there is no app to go back to.
      if (expanded || !isPhoneLocked()) patchView({ expanded });
    },
    [patchView]
  );

  const loud = view?.loud ?? false;
  const toggleLoud = useCallback(() => {
    setLoudspeaker(!loud);
    patchView({ loud: !loud });
  }, [loud, patchView]);

  const setBlocked = useCallback(
    async (peerId: string, blocked: boolean) => {
      if (!supabase || !userId) return { error: 'Sign in first.' };
      const { error } = blocked
        ? await supabase.from('user_blocks').insert({ blocker_id: userId, blocked_id: peerId })
        : await supabase
            .from('user_blocks')
            .delete()
            .eq('blocker_id', userId)
            .eq('blocked_id', peerId);
      if (error && error.code !== '23505') {
        return { error: "Couldn't save that. Please try again." };
      }
      setBlockedIds((prev) =>
        blocked ? [...new Set([...prev, peerId])] : prev.filter((id) => id !== peerId)
      );
      return {};
    },
    [supabase, userId]
  );

  // Hear about calls, and catch up on any that started before we were listening.
  useEffect(() => {
    if (!supabase || !userId) return;
    let active = true;
    openedAt.current = Date.now();

    const load = async () => {
      const { data } = await supabase
        .from('calls')
        .select('*')
        .or(`caller_id.eq.${userId},callee_id.eq.${userId}`)
        .order('created_at', { ascending: false })
        .limit(MAX_CALLS_KEPT);
      if (!active || !data) return;
      const rows = data as Call[];
      setCalls(rows);
      setCallsLoaded(true);
      const ringing = rows.find(
        (c) =>
          c.status === 'ringing' &&
          c.callee_id === userId &&
          Date.now() - new Date(c.ringing_at ?? c.created_at).getTime() < REACH_MS
      );
      const current = rows.find((c) => c.id === session.current?.call?.id);
      if (current) await onCallChangeRef.current(current);
      else if (ringing) await onCallChangeRef.current(ringing);
      else if (!session.current) leaveLockScreen();
    };

    const onChange = (change: { new: unknown }) => void onCallChangeRef.current(change.new as Call);
    const channel = supabase
      .channel(`calls-${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'calls', filter: `callee_id=eq.${userId}` },
        onChange
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'calls', filter: `callee_id=eq.${userId}` },
        onChange
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'calls', filter: `caller_id=eq.${userId}` },
        onChange
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') void load();
      });

    void supabase
      .from('user_blocks')
      .select('blocked_id')
      .then(({ data }) => {
        if (active && data) setBlockedIds(data.map((row) => row.blocked_id as string));
      });

    const appState = AppState.addEventListener('change', (state) => {
      const before = session.current;
      if (state === 'background' && Platform.OS !== 'web') {
        const ringing = before?.call;
        const person = personRef.current;
        if (!ringing || !person || ringing.status !== 'ringing') return;
        if (before.isCaller || before.answering) return;
        // The power button silences it. Leaving the app doesn't: it rings on,
        // with the notification to answer from.
        if (isScreenOff()) stopRingtone();
        if (isPhoneLocked()) return;
        void showIncomingCall({
          callId: ringing.id,
          callerId: person.id,
          callerName: person.name,
        }).catch(() => {});
        return;
      }
      if (state !== 'active') return;
      openedAt.current = Date.now();
      void load().then(() => {
        const current = session.current;
        if (!current || current !== before || current.isCaller || current.answering) return;
        if (current.call?.status !== 'ringing') return;
        // Opened from the ringing notification: the app takes over from here.
        if (Platform.OS !== 'web') patchView({ expanded: true });
        void hideIncomingCall(current.call.id).catch(() => {});
        if (Platform.OS !== 'web') startRingtone(current.call.id);
      });
    });

    return () => {
      active = false;
      appState.remove();
      void supabase.removeChannel(channel);
      // Signed out, possibly in the middle of a call.
      finish(null);
      setCalls([]);
      setCallsLoaded(false);
      setBlockedIds([]);
    };
  }, [supabase, userId, finish, patchView]);

  // Answer or open a chat, as chosen on a notification.
  const incomingCallId = view?.phase === 'incoming';
  const answerRef = useRef(answer);
  useEffect(() => {
    answerRef.current = answer;
  }, [answer]);
  const wantsToAnswer = useRef<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    const act = async () => {
      const action = await takePendingAction();
      if (action?.kind === 'open' && /^\/((chat|manager|performer|media|review-artists)(\/|$)|$)/.test(action.url)) {
        router.push(action.url as Parameters<typeof router.push>[0]);
      }
      if (action?.kind === 'answer') {
        wantsToAnswer.current = action.callId;
        if (session.current?.call?.id === action.callId && personRef.current) {
          await answerRef.current();
        }
      }
    };
    void act();
    const stopActions = onPendingAction(() => void act());
    const stopTaps = listenForNotificationTaps();
    return () => {
      stopActions();
      stopTaps();
    };
  }, [userId]);

  useEffect(() => {
    if (incomingCallId && wantsToAnswer.current === session.current?.call?.id) {
      wantsToAnswer.current = null;
      void answerRef.current();
    }
  }, [incomingCallId]);

  const value = useMemo<CallContextValue>(
    () => ({
      view,
      calls,
      callsLoaded,
      findPerson,
      blockedIds,
      startCall,
      answer,
      hangUp,
      toggleMute,
      toggleLoud,
      setExpanded,
      setBlocked,
    }),
    [
      view,
      calls,
      callsLoaded,
      findPerson,
      blockedIds,
      startCall,
      answer,
      hangUp,
      toggleMute,
      toggleLoud,
      setExpanded,
      setBlocked,
    ]
  );

  return <CallContext.Provider value={value}>{children}</CallContext.Provider>;
}

export function useCalls(): CallContextValue {
  const context = useContext(CallContext);
  if (!context) throw new Error('useCalls must be used inside CallProvider');
  return context;
}
