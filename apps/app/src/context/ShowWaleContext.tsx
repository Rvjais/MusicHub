import AsyncStorage from '@react-native-async-storage/async-storage';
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
import { Platform } from 'react-native';
import {
  DEMO_ARTIST_LISTINGS,
  DEMO_BOOKINGS,
  DEMO_MANAGER_PROFILE,
  DEMO_MESSAGES,
  DEMO_REVIEWS,
  DEMO_SOS_ALERTS,
  MAX_IMAGE_UPLOAD_BYTES,
  MAX_VIDEO_UPLOAD_BYTES,
  canTransitionBookingStatus,
  extractStoragePathFromPublicUrl,
  isValidFutureEventDate,
  normalizeIndianPhone,
  type ArtistListing,
  type ArtistPortfolio,
  type Booking,
  type BookingStatus,
  type ClaimSosResult,
  type CompletedEventItem,
  type ConversationThread,
  type MediaItem,
  type Message,
  type Profile,
  type Review,
  type SosAlert,
  type UserRole,
} from '@showwale/shared';
import {
  generateVideoThumbnailUri,
  readValidatedUploadBuffer,
} from '@/lib/mediaHelpers';
import {
  fireSosHapticsAndLocalAlert,
  registerForPushNotificationsAsync,
  subscribeToSosNotificationTaps,
} from '@/lib/notifications';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';

const DEMO_STORAGE_KEY = 'showwale_sandbox_state_v2';

export interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  city: string;
  role: UserRole;
  stageName?: string;
  category?: string;
}

export interface CreateBookingInput {
  artistId: string;
  eventDate: string;
  venueAddress: string;
  city: string;
  eventType: string;
  agreedPrice: number;
  notes?: string;
}

export interface CreateSosInput {
  requiredCategory: string;
  city: string;
  venueAddress: string;
  eventType: string;
  eventDate?: string;
  offeredPrice: number;
  notes?: string;
}

interface DemoPersistedState {
  activeRole: UserRole | null;
  managerProfile: Profile;
  artists: ArtistListing[];
  bookings: Booking[];
  sosAlerts: SosAlert[];
  messages: Message[];
  reviews: Review[];
  shortlistIds: string[];
}

interface ShowWaleContextValue {
  mode: 'supabase' | 'demo';
  loading: boolean;
  syncError: string | null;
  clearSyncError: () => void;
  isAuthenticated: boolean;
  profile: Profile | null;
  artists: ArtistListing[];
  myPortfolio: ArtistListing | null;
  bookings: Booking[];
  sosAlerts: SosAlert[];
  messages: Message[];
  conversations: ConversationThread[];
  unreadMessagesCount: number;
  reviewsByArtist: Record<string, Review[]>;
  shortlistIds: string[];
  incomingUrgentSos: SosAlert | null;
  pushStatus: string;
  dismissUrgentSos: () => void;
  refreshData: () => Promise<void>;
  toggleShortlist: (artistId: string) => Promise<{ error?: string }>;
  signInWithEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signUpWithEmail: (input: SignUpInput) => Promise<{ error?: string }>;
  sendPhoneOtp: (phone: string) => Promise<{ error?: string }>;
  verifyPhoneOtp: (
    phone: string,
    token: string,
    extra?: { fullName?: string; city?: string; role?: UserRole }
  ) => Promise<{ error?: string }>;
  enterDemoAs: (role: UserRole) => Promise<void>;
  switchDemoRole: () => Promise<void>;
  signOut: () => Promise<void>;
  updateMyProfile: (patch: Partial<Profile>) => Promise<{ error?: string }>;
  saveMyPortfolio: (patch: Partial<ArtistPortfolio>) => Promise<{ error?: string }>;
  toggleAvailability: (
    field: 'is_available',
    value: boolean
  ) => Promise<{ error?: string }>;
  uploadProfileAvatar: (
    uri: string,
    mimeType: string
  ) => Promise<{ url?: string; error?: string }>;
  uploadPortfolioMedia: (
    uri: string,
    mimeType: string,
    title?: string,
    existingMedia?: MediaItem[],
    format?: 'reel' | 'standard'
  ) => Promise<{ url?: string; error?: string }>;
  deletePortfolioMedia: (
    item: MediaItem,
    currentMedia?: MediaItem[]
  ) => Promise<{ error?: string }>;
  createBooking: (input: CreateBookingInput) => Promise<{ booking?: Booking; error?: string }>;
  updateBookingStatus: (
    bookingId: string,
    status: BookingStatus
  ) => Promise<{ error?: string }>;
  markBookingAdvancePaid: (bookingId: string) => Promise<{ error?: string }>;
  submitReview: (input: {
    bookingId: string;
    artistId: string;
    rating: number;
    comment: string;
  }) => Promise<{ error?: string }>;
  submitArtistServiceFeedback: (input: {
    bookingId: string;
    rating: number;
    feedback: string;
  }) => Promise<{ error?: string }>;
  sendMessage: (input: {
    receiverId: string;
    content: string;
    bookingId?: string | null;
  }) => Promise<{ error?: string }>;
  markThreadRead: (peerId: string) => Promise<void>;
  createSosAlert: (
    input: CreateSosInput
  ) => Promise<{ alert?: SosAlert; pushSummary?: string; error?: string }>;
  claimSosAlert: (sosId: string) => Promise<ClaimSosResult>;
  expireSosAlert: (sosId: string) => Promise<{ error?: string }>;
  enablePushNotifications: () => Promise<string>;
}

const ShowWaleContext = createContext<ShowWaleContextValue | undefined>(undefined);

function defaultDemoState(): DemoPersistedState {
  return {
    activeRole: null,
    managerProfile: DEMO_MANAGER_PROFILE,
    artists: DEMO_ARTIST_LISTINGS,
    bookings: DEMO_BOOKINGS,
    sosAlerts: DEMO_SOS_ALERTS,
    messages: DEMO_MESSAGES,
    reviews: DEMO_REVIEWS,
    shortlistIds: [],
  };
}

function upsertDemoCompletedEvent(
  artistsList: ArtistListing[],
  booking: Booking,
  patch: Partial<CompletedEventItem> = {}
): ArtistListing[] {
  return artistsList.map((artist) => {
    if (artist.artist_id !== booking.artist_id) return artist;
    const existing = artist.completed_events ?? [];
    const baseEntry: CompletedEventItem = {
      booking_id: booking.id,
      event_type: booking.event_type,
      city: booking.city,
      venue_address: booking.venue_address,
      event_date: booking.event_date,
      agreed_price: booking.agreed_price,
      is_sos_booking: booking.is_sos_booking,
      manager_name: booking.manager?.full_name || 'Event Organizer',
      completed_at: new Date().toISOString(),
    };
    const idx = existing.findIndex((e) => e.booking_id === booking.id);
    const nextEvents =
      idx >= 0
        ? existing.map((e, i) => (i === idx ? { ...e, ...patch } : e))
        : [{ ...baseEntry, ...patch }, ...existing];
    return { ...artist, completed_events: nextEvents };
  });
}

async function readDemoState(): Promise<DemoPersistedState> {
  try {
    const raw =
      Platform.OS === 'web' && typeof window !== 'undefined'
        ? window.localStorage.getItem(DEMO_STORAGE_KEY)
        : await AsyncStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return defaultDemoState();
    const parsed = {
      ...defaultDemoState(),
      ...JSON.parse(raw),
    } as DemoPersistedState;
    const seedCompletedByArtist = new Map(
      DEMO_ARTIST_LISTINGS.map((a) => [a.artist_id, a.completed_events ?? []])
    );
    const mergedArtists = (parsed.artists || DEMO_ARTIST_LISTINGS).map(
      (artist) => ({
        ...artist,
        is_sos_available: true,
        completed_events:
          artist.completed_events && artist.completed_events.length > 0
            ? artist.completed_events
            : seedCompletedByArtist.get(artist.artist_id) ?? [],
      })
    );
    const existingBookingIds = new Set(
      (parsed.bookings || []).map((b) => b.id)
    );
    const missingSeedBookings = DEMO_BOOKINGS.filter(
      (b) => !existingBookingIds.has(b.id)
    );
    return {
      ...parsed,
      artists: mergedArtists,
      bookings: [...(parsed.bookings || []), ...missingSeedBookings],
    };
  } catch {
    return defaultDemoState();
  }
}

async function writeDemoState(state: DemoPersistedState): Promise<void> {
  const raw = JSON.stringify(state);
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.localStorage.setItem(DEMO_STORAGE_KEY, raw);
    } else {
      await AsyncStorage.setItem(DEMO_STORAGE_KEY, raw);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function ShowWaleProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => getSupabaseClient(), []);
  const [forceDemo, setForceDemo] = useState<boolean>(!isSupabaseConfigured());
  const mode: 'supabase' | 'demo' =
    supabase && !forceDemo ? 'supabase' : 'demo';

  const [loading, setLoading] = useState<boolean>(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [artists, setArtists] = useState<ArtistListing[]>(DEMO_ARTIST_LISTINGS);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [sosAlerts, setSosAlerts] = useState<SosAlert[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [reviews, setReviews] = useState<Review[]>(DEMO_REVIEWS);
  const [shortlistIds, setShortlistIds] = useState<string[]>([]);
  const [managerProfilesById, setManagerProfilesById] = useState<
    Record<string, Profile>
  >({
    [DEMO_MANAGER_PROFILE.id]: DEMO_MANAGER_PROFILE,
  });
  const [incomingUrgentSos, setIncomingUrgentSos] = useState<SosAlert | null>(
    null
  );
  const [pushStatus, setPushStatus] = useState<string>(
    Platform.OS === 'web'
      ? 'Realtime in-app SOS alerts active'
      : 'Tap to register Android FCM push alerts'
  );

  const demoRef = useRef<DemoPersistedState>(defaultDemoState());
  const profileRef = useRef<Profile | null>(null);
  const myPortfolioRef = useRef<ArtistListing | null>(null);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  const syncFromDemo = useCallback((state: DemoPersistedState) => {
    demoRef.current = state;
    setArtists(state.artists);
    setBookings(state.bookings);
    setSosAlerts(state.sosAlerts);
    setMessages(state.messages);
    setReviews(state.reviews);
    setShortlistIds(state.shortlistIds ?? []);
    setSyncError(null);
    setManagerProfilesById({ [state.managerProfile.id]: state.managerProfile });
    if (state.activeRole === 'manager') {
      setProfile(state.managerProfile);
    } else if (state.activeRole === 'artist') {
      // Demo artist logs in as Sandhu Live (or first artist)
      setProfile(state.artists[0]?.profile ?? null);
    } else {
      setProfile(null);
    }
  }, []);

  const refreshBookingsOnly = useCallback(
    async (userId: string) => {
      if (!supabase) return;
      const { data: bookingsData, error } = await supabase
        .from('bookings')
        .select('*, manager:profiles!manager_id(*), artist:profiles!artist_id(*)')
        .or(`manager_id.eq.${userId},artist_id.eq.${userId}`)
        .order('event_date', { ascending: true });
      if (error || !bookingsData) return;

      const byArtistId: Record<string, ArtistPortfolio> = {};
      for (const a of artists) byArtistId[a.artist_id] = a;
      const mapped = (bookingsData as unknown as Booking[]).map((b) => ({
        ...b,
        artist_portfolio: byArtistId[b.artist_id],
      }));
      setBookings(mapped);
    },
    [supabase, artists]
  );

  const loadSupabaseData = useCallback(
    async (userId: string) => {
      if (!supabase) return;
      setSyncError(null);

      const [
        profileRes,
        artistsRes,
        bookingsRes,
        sosRes,
        messagesRes,
        reviewsRes,
        shortlistRes,
      ] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
        supabase
          .from('artist_portfolios')
          .select('*, profile:profiles!artist_id(*)')
          .order('rating_avg', { ascending: false }),
        supabase
          .from('bookings')
          .select(
            '*, manager:profiles!manager_id(*), artist:profiles!artist_id(*)'
          )
          .or(`manager_id.eq.${userId},artist_id.eq.${userId}`)
          .order('event_date', { ascending: true }),
        supabase
          .from('sos_alerts')
          .select(
            '*, manager:profiles!manager_id(*), claimed_artist:profiles!claimed_by(*)'
          )
          .order('created_at', { ascending: false }),
        supabase
          .from('messages')
          .select('*')
          .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
          .order('created_at', { ascending: true }),
        supabase
          .from('reviews')
          .select('*, manager:profiles!manager_id(id, full_name, city)')
          .order('created_at', { ascending: false }),
        supabase
          .from('shortlists')
          .select('artist_id')
          .eq('manager_id', userId),
      ]);

      const queryErr =
        profileRes.error ||
        artistsRes.error ||
        bookingsRes.error ||
        sosRes.error ||
        messagesRes.error ||
        reviewsRes.error;
      if (queryErr) {
        setSyncError(queryErr.message);
      }

      let loadedProfile = profileRes.data as Profile | null;
      if (!loadedProfile) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const fallbackProfile: Partial<Profile> = {
            id: user.id,
            role: (user.user_metadata?.role as UserRole) || 'manager',
            full_name:
              user.user_metadata?.full_name ||
              user.email?.split('@')[0] ||
              'ShowWale User',
            phone: user.phone || user.user_metadata?.phone || null,
            city: user.user_metadata?.city || 'Ludhiana',
          };
          const { data: created } = await supabase
            .from('profiles')
            .insert(fallbackProfile)
            .select('*')
            .maybeSingle();
          loadedProfile = (created as Profile) || null;
        }
      }

      const loadedArtists = (artistsRes.data ?? []) as unknown as ArtistListing[];
      const portfolioByArtistId: Record<string, ArtistPortfolio> = {};
      for (const a of loadedArtists) {
        portfolioByArtistId[a.artist_id] = a;
      }

      const loadedBookings = ((bookingsRes.data ?? []) as unknown as Booking[]).map(
        (b) => ({
          ...b,
          artist_portfolio: portfolioByArtistId[b.artist_id],
        })
      );

      const nowMs = Date.now();
      const loadedSosAlerts = ((sosRes.data ?? []) as unknown as SosAlert[])
        .map((s) => ({
          ...s,
          status:
            s.status === 'open' && new Date(s.expires_at).getTime() < nowMs
              ? ('expired' as const)
              : s.status,
          claimed_portfolio: s.claimed_by
            ? portfolioByArtistId[s.claimed_by]
            : undefined,
        }));

      const loadedReviews = ((reviewsRes.data ?? []) as unknown as Review[]).map(
        (r) => ({
          ...r,
          manager:
            r.manager ??
            (r.reviewer_name
              ? {
                  id: r.manager_id,
                  full_name: r.reviewer_name,
                  city: r.reviewer_city || 'Punjab',
                }
              : undefined),
        })
      );

      const loadedManagers: Record<string, Profile> = {};
      for (const b of loadedBookings) {
        if (b.manager) loadedManagers[b.manager.id] = b.manager;
      }
      for (const s of loadedSosAlerts) {
        if (s.manager) loadedManagers[s.manager.id] = s.manager;
      }

      setProfile(loadedProfile);
      setArtists(loadedArtists);
      setBookings(loadedBookings);
      setSosAlerts(loadedSosAlerts);
      setMessages((messagesRes.data ?? []) as Message[]);
      setReviews(loadedReviews);
      setShortlistIds(
        ((shortlistRes.data ?? []) as { artist_id: string }[]).map(
          (row) => row.artist_id
        )
      );
      setManagerProfilesById((prev) => ({ ...prev, ...loadedManagers }));
    },
    [supabase]
  );

  const refreshData = useCallback(async () => {
    if (mode === 'demo') {
      const state = await readDemoState();
      syncFromDemo(state);
      return;
    }
    if (supabase && profileRef.current?.id) {
      await loadSupabaseData(profileRef.current.id);
    }
  }, [mode, supabase, loadSupabaseData, syncFromDemo]);

  // Initial session hydration
  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      if (mode === 'demo' || !supabase) {
        const demoState = await readDemoState();
        if (active) {
          syncFromDemo(demoState);
          setLoading(false);
        }
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user && active) {
        await loadSupabaseData(session.user.id);
      } else if (active) {
        // Load public artist catalog even before auth
        const { data: publicArtists } = await supabase
          .from('artist_portfolios')
          .select('*, profile:profiles!artist_id(*)')
          .order('rating_avg', { ascending: false });
        if (publicArtists && publicArtists.length > 0 && active) {
          setArtists(publicArtists as unknown as ArtistListing[]);
        }
      }

      if (active) setLoading(false);
    }

    init();

    if (!supabase || mode === 'demo') {
      return () => {
        active = false;
      };
    }

    const { data: authSub } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (!active) return;
        if (session?.user) {
          setForceDemo(false);
          await loadSupabaseData(session.user.id);
        } else {
          setProfile(null);
          setBookings([]);
          setSosAlerts([]);
          setMessages([]);
        }
      }
    );

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
    };
  }, [mode, supabase, loadSupabaseData, syncFromDemo]);

  // Supabase Realtime Subscriptions for messages, sos_alerts, and bookings
  useEffect(() => {
    if (mode !== 'supabase' || !supabase || !profile?.id) return;
    const userId = profile.id;

    const channel = supabase
      .channel(`showwale-live-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const msg = payload.new as Message;
            if (msg.sender_id === userId || msg.receiver_id === userId) {
              setMessages((prev) =>
                prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
              );
              const peerId =
                msg.sender_id === userId ? msg.receiver_id : msg.sender_id;
              void supabase
                .from('profiles')
                .select('*')
                .eq('id', peerId)
                .maybeSingle()
                .then(({ data: peerProf }) => {
                  if (peerProf) {
                    const p = peerProf as Profile;
                    setManagerProfilesById((prev) =>
                      prev[p.id] ? prev : { ...prev, [p.id]: p }
                    );
                  }
                });
            }
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new as Message;
            setMessages((prev) =>
              prev.map((m) => (m.id === updated.id ? updated : m))
            );
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'sos_alerts' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const alert = payload.new as SosAlert;
            setSosAlerts((prev) =>
              prev.some((s) => s.id === alert.id) ? prev : [alert, ...prev]
            );
            const current = profileRef.current;
            if (current?.role === 'artist' && alert.status === 'open') {
              setIncomingUrgentSos(alert);
              void fireSosHapticsAndLocalAlert(alert);
            }
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new as SosAlert;
            setSosAlerts((prev) =>
              prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s))
            );
            setIncomingUrgentSos((curr) =>
              curr && curr.id === updated.id && updated.status !== 'open'
                ? null
                : curr
            );
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bookings' },
        () => {
          void refreshBookingsOnly(userId);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [mode, supabase, profile?.id, refreshBookingsOnly]);

  // Deep-link Android / iOS SOS notification taps straight into Artist Radar
  useEffect(() => {
    const unsubscribe = subscribeToSosNotificationTaps((sosId) => {
      const existing = sosAlerts.find((s) => s.id === sosId);
      if (existing && existing.status === 'open') {
        setIncomingUrgentSos(existing);
      } else if (supabase && mode === 'supabase') {
        void supabase
          .from('sos_alerts')
          .select('*, manager:profiles!manager_id(*)')
          .eq('id', sosId)
          .maybeSingle()
          .then(({ data }) => {
            if (data && (data as SosAlert).status === 'open') {
              setIncomingUrgentSos(data as SosAlert);
            }
          });
      }
      if (profileRef.current?.role === 'artist') {
        router.push('/performer');
      }
    });
    return unsubscribe;
  }, [sosAlerts, supabase, mode]);

  const myPortfolio = useMemo(() => {
    if (!profile || profile.role !== 'artist') return null;
    return artists.find((a) => a.artist_id === profile.id) ?? null;
  }, [artists, profile]);

  useEffect(() => {
    myPortfolioRef.current = myPortfolio;
  }, [myPortfolio]);

  const enablePushNotifications = useCallback(async (): Promise<string> => {
    const res = await registerForPushNotificationsAsync();
    setPushStatus(res.status);
    if (
      mode === 'supabase' &&
      supabase &&
      profileRef.current?.id &&
      (res.expoPushToken || res.fcmToken)
    ) {
      await supabase
        .from('profiles')
        .update({
          expo_push_token: res.expoPushToken,
          fcm_token: res.fcmToken,
        })
        .eq('id', profileRef.current.id);
    }
    return res.status;
  }, [mode, supabase]);

  // Register Android notification channel cleanly on mount
  useEffect(() => {
    if (!profile?.id || Platform.OS === 'web') return;
    let mounted = true;
    const currentUserId = profile.id;

    void registerForPushNotificationsAsync().then((res) => {
      if (!mounted) return;
      setPushStatus(res.status);
      if (
        mode === 'supabase' &&
        supabase &&
        (res.expoPushToken || res.fcmToken)
      ) {
        void supabase
          .from('profiles')
          .update({
            expo_push_token: res.expoPushToken,
            fcm_token: res.fcmToken,
          })
          .eq('id', currentUserId);
      }
    });

    return () => {
      mounted = false;
    };
  }, [profile?.id, mode, supabase]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!supabase) {
        return {
          error:
            'Supabase URL/Key not configured yet. Use Demo Login below or add EXPO_PUBLIC_SUPABASE_URL in .env.',
        };
      }
      setForceDemo(false);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) return { error: error.message };
      if (data.user) {
        await loadSupabaseData(data.user.id);
      }
      return {};
    },
    [supabase, loadSupabaseData]
  );

  const signUpWithEmail = useCallback(
    async (input: SignUpInput) => {
      if (!supabase) {
        return {
          error:
            'Supabase URL/Key not configured yet. Try Demo Role Login below to test the platform immediately.',
        };
      }
      setForceDemo(false);
      const normalizedPhone = normalizeIndianPhone(input.phone);
      const { data, error } = await supabase.auth.signUp({
        email: input.email.trim(),
        password: input.password,
        options: {
          data: {
            role: input.role,
            full_name: input.fullName.trim(),
            phone: normalizedPhone,
            city: input.city,
            stage_name: input.stageName?.trim() || input.fullName.trim(),
            category: input.category || 'Singer',
          },
        },
      });
      if (error) return { error: error.message };
      if (data.user && data.session) {
        await loadSupabaseData(data.user.id);
      } else if (data.user && !data.session) {
        return {
          error:
            'Account created! Please check your email inbox to confirm your address before signing in.',
        };
      }
      return {};
    },
    [supabase, loadSupabaseData]
  );

  const sendPhoneOtp = useCallback(
    async (phone: string) => {
      if (!supabase) {
        return {
          error:
            'Supabase Phone OTP requires Supabase project credentials with an SMS provider configured.',
        };
      }
      const { error } = await supabase.auth.signInWithOtp({
        phone: normalizeIndianPhone(phone),
      });
      return error ? { error: error.message } : {};
    },
    [supabase]
  );

  const verifyPhoneOtp = useCallback(
    async (
      phone: string,
      token: string,
      extra?: { fullName?: string; city?: string; role?: UserRole }
    ) => {
      if (!supabase) {
        return { error: 'Supabase not configured.' };
      }
      setForceDemo(false);
      const normalized = normalizeIndianPhone(phone);
      const { data, error } = await supabase.auth.verifyOtp({
        phone: normalized,
        token: token.trim(),
        type: 'sms',
      });
      if (error) return { error: error.message };
      if (data.user) {
        if (extra?.fullName || extra?.city) {
          await supabase
            .from('profiles')
            .update({
              full_name: extra.fullName || 'Punjab Event Host',
              phone: normalized,
              city: extra.city || 'Ludhiana',
            })
            .eq('id', data.user.id);
        }
        await loadSupabaseData(data.user.id);
      }
      return {};
    },
    [supabase, loadSupabaseData]
  );

  const enterDemoAs = useCallback(
    async (role: UserRole) => {
      setForceDemo(true);
      const current = await readDemoState();
      const next: DemoPersistedState = { ...current, activeRole: role };
      await writeDemoState(next);
      syncFromDemo(next);
    },
    [syncFromDemo]
  );

  const switchDemoRole = useCallback(async () => {
    const nextRole: UserRole =
      profileRef.current?.role === 'manager' ? 'artist' : 'manager';
    await enterDemoAs(nextRole);
  }, [enterDemoAs]);

  const signOut = useCallback(async () => {
    setIncomingUrgentSos(null);
    if (mode === 'supabase' && supabase) {
      await supabase.auth.signOut();
    }
    const current = await readDemoState();
    const next: DemoPersistedState = { ...current, activeRole: null };
    await writeDemoState(next);
    setProfile(null);
  }, [mode, supabase]);

  const updateMyProfile = useCallback(
    async (patch: Partial<Profile>) => {
      const curr = profileRef.current;
      if (!curr) return { error: 'Not signed in' };

      if (mode === 'demo') {
        const state = await readDemoState();
        if (curr.role === 'manager') {
          state.managerProfile = { ...state.managerProfile, ...patch };
        } else {
          state.artists = state.artists.map((a) =>
            a.artist_id === curr.id
              ? { ...a, profile: { ...a.profile, ...patch } }
              : a
          );
        }
        await writeDemoState(state);
        syncFromDemo(state);
        return {};
      }

      if (!supabase) return { error: 'Supabase unavailable' };
      const { error } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', curr.id);
      if (error) return { error: error.message };
      await loadSupabaseData(curr.id);
      return {};
    },
    [mode, supabase, loadSupabaseData, syncFromDemo]
  );

  const saveMyPortfolio = useCallback(
    async (patch: Partial<ArtistPortfolio>) => {
      const curr = profileRef.current;
      if (!curr || curr.role !== 'artist') {
        return { error: 'Artist account required' };
      }

      if (mode === 'demo') {
        const state = await readDemoState();
        state.artists = state.artists.map((a) =>
          a.artist_id === curr.id ? { ...a, ...patch } : a
        );
        await writeDemoState(state);
        syncFromDemo(state);
        return {};
      }

      if (!supabase) return { error: 'Supabase unavailable' };
      const existing = artists.find((a) => a.artist_id === curr.id);
      if (existing) {
        const { error } = await supabase
          .from('artist_portfolios')
          .update(patch)
          .eq('artist_id', curr.id);
        if (error) return { error: error.message };
      } else {
        const { error } = await supabase.from('artist_portfolios').insert({
          artist_id: curr.id,
          stage_name: patch.stage_name || curr.full_name,
          category: patch.category || 'Singer',
          is_sos_available: true,
          ...patch,
        });
        if (error) return { error: error.message };
      }
      await loadSupabaseData(curr.id);
      return {};
    },
    [mode, supabase, artists, loadSupabaseData, syncFromDemo]
  );

  const toggleAvailability = useCallback(
    async (field: 'is_available', value: boolean) => {
      return saveMyPortfolio({ [field]: value });
    },
    [saveMyPortfolio]
  );

  const uploadProfileAvatar = useCallback(
    async (uri: string, mimeType: string) => {
      const curr = profileRef.current;
      if (!curr) return { error: 'Not signed in' };

      if (mode === 'demo' || !supabase) {
        const res = await updateMyProfile({ avatar_url: uri });
        if (res.error) return { error: res.error };
        return { url: uri };
      }

      const payload = await readValidatedUploadBuffer(
        uri,
        MAX_IMAGE_UPLOAD_BYTES
      );
      if (payload.error || !payload.buffer) {
        return { error: payload.error || 'Could not validate profile photo.' };
      }

      try {
        const ext = mimeType.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
        const objectPath = `${curr.id}/avatar-${Date.now()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(objectPath, payload.buffer, {
            contentType: mimeType,
            upsert: true,
          });

        if (uploadError) return { error: uploadError.message };

        const {
          data: { publicUrl },
        } = supabase.storage.from('avatars').getPublicUrl(objectPath);

        const prevPath = curr.avatar_url
          ? extractStoragePathFromPublicUrl(curr.avatar_url, 'avatars')
          : null;
        if (prevPath && prevPath.startsWith(`${curr.id}/`)) {
          void supabase.storage.from('avatars').remove([prevPath]);
        }

        const res = await updateMyProfile({ avatar_url: publicUrl });
        if (res.error) return { error: res.error };
        return { url: publicUrl };
      } catch (err) {
        return {
          error:
            err instanceof Error ? err.message : 'Profile picture upload failed',
        };
      }
    },
    [mode, supabase, updateMyProfile]
  );

  const uploadPortfolioMedia = useCallback(
    async (
      uri: string,
      mimeType: string,
      title?: string,
      existingMedia?: MediaItem[],
      format?: 'reel' | 'standard'
    ) => {
      const curr = profileRef.current;
      if (!curr) return { error: 'Not signed in' };

      const mediaType: MediaItem['type'] = mimeType.startsWith('video')
        ? 'video'
        : 'image';
      const resolvedFormat: MediaItem['format'] =
        format ?? (mediaType === 'video' ? 'reel' : 'standard');
      const baseMedia = existingMedia ?? myPortfolio?.media_urls ?? [];

      const generatedThumbUri =
        mediaType === 'video' ? await generateVideoThumbnailUri(uri) : null;

      if (mode === 'demo' || !supabase) {
        const newItem: MediaItem = {
          type: mediaType,
          url: uri,
          title:
            title || (resolvedFormat === 'reel' ? 'Stage Reel' : 'Stage Highlight'),
          format: resolvedFormat,
          ...(generatedThumbUri ? { thumbnail_url: generatedThumbUri } : {}),
        };
        const res = await saveMyPortfolio({
          media_urls: [newItem, ...baseMedia],
        });
        if (res.error) return { error: res.error };
        return { url: uri };
      }

      const maxBytes =
        mediaType === 'video' ? MAX_VIDEO_UPLOAD_BYTES : MAX_IMAGE_UPLOAD_BYTES;
      const payload = await readValidatedUploadBuffer(uri, maxBytes);
      if (payload.error || !payload.buffer) {
        return { error: payload.error || 'Could not validate media file.' };
      }

      try {
        const ext =
          mimeType.split('/')[1]?.replace('quicktime', 'mov') ||
          (mediaType === 'video' ? 'mp4' : 'jpg');
        const ts = Date.now();
        const objectPath = `${curr.id}/${ts}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from('portfolios')
          .upload(objectPath, payload.buffer, {
            contentType: mimeType,
            upsert: false,
          });

        if (uploadError) return { error: uploadError.message };

        const {
          data: { publicUrl },
        } = supabase.storage.from('portfolios').getPublicUrl(objectPath);

        let publicThumbUrl: string | undefined;
        if (generatedThumbUri) {
          const thumbPayload = await readValidatedUploadBuffer(
            generatedThumbUri,
            MAX_IMAGE_UPLOAD_BYTES
          );
          if (thumbPayload.buffer) {
            const thumbPath = `${curr.id}/thumb-${ts}.jpg`;
            const { error: thumbErr } = await supabase.storage
              .from('portfolios')
              .upload(thumbPath, thumbPayload.buffer, {
                contentType: 'image/jpeg',
                upsert: false,
              });
            if (!thumbErr) {
              publicThumbUrl = supabase.storage
                .from('portfolios')
                .getPublicUrl(thumbPath).data.publicUrl;
            }
          }
        }

        const newItem: MediaItem = {
          type: mediaType,
          url: publicUrl,
          title:
            title ||
            (resolvedFormat === 'reel'
              ? 'Uploaded Stage Reel'
              : 'Uploaded Performance Clip'),
          format: resolvedFormat,
          ...(publicThumbUrl ? { thumbnail_url: publicThumbUrl } : {}),
        };
        await saveMyPortfolio({
          media_urls: [newItem, ...baseMedia],
        });

        return { url: publicUrl };
      } catch (err) {
        return {
          error: err instanceof Error ? err.message : 'Media upload failed',
        };
      }
    },
    [mode, supabase, myPortfolio, saveMyPortfolio]
  );

  const deletePortfolioMedia = useCallback(
    async (item: MediaItem, currentMedia?: MediaItem[]) => {
      const curr = profileRef.current;
      if (!curr || curr.role !== 'artist') {
        return { error: 'Artist account required' };
      }

      if (mode === 'supabase' && supabase) {
        const pathsToDelete: string[] = [];
        const mediaPath = extractStoragePathFromPublicUrl(item.url, 'portfolios');
        if (mediaPath && mediaPath.startsWith(`${curr.id}/`)) {
          pathsToDelete.push(mediaPath);
        }
        if (item.thumbnail_url) {
          const thumbPath = extractStoragePathFromPublicUrl(
            item.thumbnail_url,
            'portfolios'
          );
          if (thumbPath && thumbPath.startsWith(`${curr.id}/`)) {
            pathsToDelete.push(thumbPath);
          }
        }
        if (pathsToDelete.length > 0) {
          void supabase.storage.from('portfolios').remove(pathsToDelete);
        }
      }

      const sourceList = currentMedia ?? myPortfolio?.media_urls ?? [];
      const nextList = sourceList.filter(
        (m) => !(m.url === item.url && m.title === item.title)
      );
      return saveMyPortfolio({ media_urls: nextList });
    },
    [mode, supabase, myPortfolio, saveMyPortfolio]
  );

  const toggleShortlist = useCallback(
    async (artistId: string) => {
      const curr = profileRef.current;
      if (!curr) return { error: 'Sign in to shortlist artists.' };
      const exists = shortlistIds.includes(artistId);

      if (mode === 'demo' || !supabase) {
        const state = await readDemoState();
        const currList = state.shortlistIds ?? [];
        state.shortlistIds = exists
          ? currList.filter((id) => id !== artistId)
          : [artistId, ...currList];
        await writeDemoState(state);
        syncFromDemo(state);
        return {};
      }

      if (exists) {
        const { error } = await supabase
          .from('shortlists')
          .delete()
          .eq('manager_id', curr.id)
          .eq('artist_id', artistId);
        if (error) return { error: error.message };
        setShortlistIds((prev) => prev.filter((id) => id !== artistId));
      } else {
        const { error } = await supabase
          .from('shortlists')
          .insert({ manager_id: curr.id, artist_id: artistId });
        if (error) return { error: error.message };
        setShortlistIds((prev) =>
          prev.includes(artistId) ? prev : [artistId, ...prev]
        );
      }
      return {};
    },
    [mode, supabase, shortlistIds, syncFromDemo]
  );

  const createBooking = useCallback(
    async (input: CreateBookingInput) => {
      const curr = profileRef.current;
      if (!curr || curr.role !== 'manager') {
        return { error: 'Sign in as an Event Manager to book artists' };
      }

      const targetDate = new Date(input.eventDate);
      if (!isValidFutureEventDate(targetDate)) {
        return { error: 'Choose an upcoming date and time (not in the past).' };
      }

      const conflict = bookings.find(
        (b) =>
          b.artist_id === input.artistId &&
          b.status === 'confirmed' &&
          Math.abs(new Date(b.event_date).getTime() - targetDate.getTime()) <
            4 * 3600000
      );
      if (conflict) {
        return {
          error:
            'This artist already has a confirmed show around this time. Pick another slot.',
        };
      }

      if (mode === 'demo') {
        const state = await readDemoState();
        const artistListing = state.artists.find(
          (a) => a.artist_id === input.artistId
        );
        const newBooking: Booking = {
          id: makeUuid(),
          manager_id: curr.id,
          artist_id: input.artistId,
          event_date: input.eventDate,
          venue_address: input.venueAddress,
          city: input.city,
          event_type: input.eventType,
          agreed_price: input.agreedPrice,
          notes: input.notes || '',
          status: 'pending',
          is_sos_booking: false,
          created_at: new Date().toISOString(),
          manager: curr,
          artist: artistListing?.profile,
          artist_portfolio: artistListing,
        };
        state.bookings = [newBooking, ...state.bookings];
        await writeDemoState(state);
        syncFromDemo(state);
        return { booking: newBooking };
      }

      if (!supabase) return { error: 'Supabase unavailable' };
      const { data, error } = await supabase
        .from('bookings')
        .insert({
          manager_id: curr.id,
          artist_id: input.artistId,
          event_date: input.eventDate,
          venue_address: input.venueAddress,
          city: input.city,
          event_type: input.eventType,
          agreed_price: input.agreedPrice,
          notes: input.notes || '',
          status: 'pending',
          is_sos_booking: false,
        })
        .select('*')
        .single();

      if (error) return { error: error.message };
      await refreshBookingsOnly(curr.id);
      return { booking: data as Booking };
    },
    [mode, supabase, bookings, refreshBookingsOnly, syncFromDemo]
  );

  const updateBookingStatus = useCallback(
    async (bookingId: string, status: BookingStatus) => {
      const curr = profileRef.current;
      if (!curr) return { error: 'Authentication required' };

      const target = bookings.find((b) => b.id === bookingId);
      if (
        target &&
        !canTransitionBookingStatus(target.status, status, curr.role)
      ) {
        return {
          error: `Cannot change booking from ${target.status} to ${status}.`,
        };
      }

      if (mode === 'demo') {
        const state = await readDemoState();
        let completedBooking: Booking | null = null;
        state.bookings = state.bookings.map((b) => {
          if (b.id !== bookingId) return b;
          const next = { ...b, status };
          if (status === 'completed') completedBooking = next;
          return next;
        });
        if (completedBooking) {
          state.artists = upsertDemoCompletedEvent(
            state.artists,
            completedBooking
          );
        }
        await writeDemoState(state);
        syncFromDemo(state);
        return {};
      }

      if (!supabase) return { error: 'Supabase unavailable' };
      const { error } = await supabase
        .from('bookings')
        .update({ status })
        .eq('id', bookingId);
      if (error) return { error: error.message };
      if (status === 'completed') {
        await loadSupabaseData(curr.id);
      } else {
        await refreshBookingsOnly(curr.id);
      }
      return {};
    },
    [mode, supabase, bookings, loadSupabaseData, refreshBookingsOnly, syncFromDemo]
  );

  const markBookingAdvancePaid = useCallback(
    async (bookingId: string) => {
      const curr = profileRef.current;
      if (!curr) return { error: 'Authentication required' };

      if (mode === 'demo') {
        const state = await readDemoState();
        state.bookings = state.bookings.map((b) =>
          b.id === bookingId ? { ...b, advance_paid: true } : b
        );
        await writeDemoState(state);
        syncFromDemo(state);
        return {};
      }

      if (!supabase) return { error: 'Supabase unavailable' };
      const { error } = await supabase
        .from('bookings')
        .update({ advance_paid: true })
        .eq('id', bookingId);
      if (error) return { error: error.message };
      await refreshBookingsOnly(curr.id);
      return {};
    },
    [mode, supabase, refreshBookingsOnly, syncFromDemo]
  );

  const submitReview = useCallback(
    async (input: {
      bookingId: string;
      artistId: string;
      rating: number;
      comment: string;
    }) => {
      const curr = profileRef.current;
      if (!curr) return { error: 'Authentication required' };

      if (mode === 'demo') {
        const state = await readDemoState();
        if (state.reviews.some((r) => r.booking_id === input.bookingId)) {
          return { error: 'You already submitted a review for this booking.' };
        }
        const newReview: Review = {
          id: makeUuid(),
          booking_id: input.bookingId,
          manager_id: curr.id,
          artist_id: input.artistId,
          rating: input.rating,
          comment: input.comment,
          reviewer_name: curr.full_name,
          reviewer_city: curr.city,
          created_at: new Date().toISOString(),
          manager: { id: curr.id, full_name: curr.full_name, city: curr.city },
        };
        state.reviews = [newReview, ...state.reviews];
        const artistReviews = state.reviews.filter(
          (r) => r.artist_id === input.artistId
        );
        const avg =
          artistReviews.reduce((acc, r) => acc + r.rating, 0) /
          Math.max(1, artistReviews.length);
        state.artists = state.artists.map((a) =>
          a.artist_id === input.artistId
            ? {
                ...a,
                rating_avg: Number(avg.toFixed(2)),
                review_count: a.review_count + 1,
              }
            : a
        );
        const reviewedBooking = state.bookings.find(
          (b) => b.id === input.bookingId
        );
        if (reviewedBooking) {
          state.artists = upsertDemoCompletedEvent(
            state.artists,
            reviewedBooking,
            {
              manager_rating: input.rating,
              manager_feedback: input.comment,
            }
          );
        }
        await writeDemoState(state);
        syncFromDemo(state);
        return {};
      }

      if (!supabase) return { error: 'Supabase unavailable' };
      const { error } = await supabase.from('reviews').insert({
        booking_id: input.bookingId,
        manager_id: curr.id,
        artist_id: input.artistId,
        rating: input.rating,
        comment: input.comment,
      });
      if (error) return { error: error.message };
      await loadSupabaseData(curr.id);
      return {};
    },
    [mode, supabase, loadSupabaseData, syncFromDemo]
  );

  const submitArtistServiceFeedback = useCallback(
    async (input: {
      bookingId: string;
      rating: number;
      feedback: string;
    }) => {
      const curr = profileRef.current;
      if (!curr || curr.role !== 'artist') {
        return { error: 'Artist account required' };
      }
      const cleanFeedback = input.feedback.trim();
      if (input.rating < 1 || input.rating > 5) {
        return { error: 'Please select a star rating between 1 and 5.' };
      }

      if (mode === 'demo') {
        const state = await readDemoState();
        const targetBooking = state.bookings.find(
          (b) => b.id === input.bookingId && b.artist_id === curr.id
        );
        if (!targetBooking) {
          return { error: 'Completed booking not found.' };
        }
        if (targetBooking.status !== 'completed') {
          return { error: 'Mark the event completed before rating the service.' };
        }
        state.artists = upsertDemoCompletedEvent(state.artists, targetBooking, {
          artist_rating: input.rating,
          artist_feedback: cleanFeedback,
        });
        await writeDemoState(state);
        syncFromDemo(state);
        return {};
      }

      if (!supabase) return { error: 'Supabase unavailable' };
      const { data, error } = await supabase.rpc(
        'submit_artist_service_feedback',
        {
          p_booking_id: input.bookingId,
          p_rating: input.rating,
          p_feedback: cleanFeedback,
        }
      );
      if (error) return { error: error.message };
      const result = data as { success?: boolean; error?: string } | null;
      if (result && result.success === false) {
        return { error: result.error || 'Could not save service feedback.' };
      }
      await loadSupabaseData(curr.id);
      return {};
    },
    [mode, supabase, loadSupabaseData, syncFromDemo]
  );

  const sendMessage = useCallback(
    async (input: {
      receiverId: string;
      content: string;
      bookingId?: string | null;
    }) => {
      const curr = profileRef.current;
      if (!curr) return { error: 'Authentication required' };
      const trimmed = input.content.trim();
      if (!trimmed) return { error: 'Message cannot be empty' };

      if (mode === 'demo') {
        const state = await readDemoState();
        const msg: Message = {
          id: makeUuid(),
          sender_id: curr.id,
          receiver_id: input.receiverId,
          booking_id: input.bookingId ?? null,
          content: trimmed,
          is_read: false,
          created_at: new Date().toISOString(),
        };
        state.messages = [...state.messages, msg];
        await writeDemoState(state);
        syncFromDemo(state);
        return {};
      }

      if (!supabase) return { error: 'Supabase unavailable' };
      const { data, error } = await supabase
        .from('messages')
        .insert({
          sender_id: curr.id,
          receiver_id: input.receiverId,
          booking_id: input.bookingId ?? null,
          content: trimmed,
        })
        .select('*')
        .single();
      if (error) return { error: error.message };
      if (data) {
        setMessages((prev) =>
          prev.some((m) => m.id === (data as Message).id)
            ? prev
            : [...prev, data as Message]
        );
      }
      return {};
    },
    [mode, supabase, syncFromDemo]
  );

  const markThreadRead = useCallback(
    async (peerId: string) => {
      const curr = profileRef.current;
      if (!curr) return;

      if (mode === 'demo') {
        const state = await readDemoState();
        let changed = false;
        state.messages = state.messages.map((m) => {
          if (m.sender_id === peerId && m.receiver_id === curr.id && !m.is_read) {
            changed = true;
            return { ...m, is_read: true };
          }
          return m;
        });
        if (changed) {
          await writeDemoState(state);
          syncFromDemo(state);
        }
        return;
      }

      if (!supabase) return;
      await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('sender_id', peerId)
        .eq('receiver_id', curr.id)
        .eq('is_read', false);
      setMessages((prev) =>
        prev.map((m) =>
          m.sender_id === peerId && m.receiver_id === curr.id
            ? { ...m, is_read: true }
            : m
        )
      );
    },
    [mode, supabase, syncFromDemo]
  );

  const createSosAlert = useCallback(
    async (input: CreateSosInput) => {
      const curr = profileRef.current;
      if (!curr || curr.role !== 'manager') {
        return { error: 'Only Event Managers can trigger an SOS broadcast' };
      }

      if (mode === 'demo') {
        const state = await readDemoState();
        const alert: SosAlert = {
          id: makeUuid(),
          manager_id: curr.id,
          required_category: input.requiredCategory,
          city: input.city,
          venue_address: input.venueAddress,
          event_type: input.eventType,
          event_date:
            input.eventDate || new Date(Date.now() + 3 * 3600000).toISOString(),
          offered_price: input.offeredPrice,
          notes: input.notes || '',
          status: 'open',
          claimed_by: null,
          expires_at: new Date(Date.now() + 6 * 3600000).toISOString(),
          created_at: new Date().toISOString(),
          manager: curr,
        };
        state.sosAlerts = [alert, ...state.sosAlerts];
        await writeDemoState(state);
        syncFromDemo(state);
        const matchingCount = state.artists.filter(
          (a) =>
            a.category.toLowerCase() === input.requiredCategory.toLowerCase()
        ).length;
        return {
          alert,
          pushSummary: `Broadcast live to ${Math.max(1, matchingCount)} matching standby artist(s) in Punjab (switch to Artist in Profile to claim it!).`,
        };
      }

      if (!supabase) return { error: 'Supabase unavailable' };
      const { data, error } = await supabase
        .from('sos_alerts')
        .insert({
          manager_id: curr.id,
          required_category: input.requiredCategory,
          city: input.city,
          venue_address: input.venueAddress,
          event_type: input.eventType,
          event_date:
            input.eventDate || new Date(Date.now() + 3 * 3600000).toISOString(),
          offered_price: input.offeredPrice,
          notes: input.notes || '',
        })
        .select('*, manager:profiles!manager_id(*)')
        .single();

      if (error || !data) {
        return { error: error?.message || 'Failed to broadcast SOS alert' };
      }

      let pushSummary = 'Live SOS alert broadcast via Supabase Realtime.';
      try {
        const { data: fnData } = await supabase.functions.invoke(
          'send-sos-push',
          {
            body: { sos_alert_id: (data as SosAlert).id },
          }
        );
        if (fnData && typeof fnData === 'object') {
          const matched = (fnData as { matched_artists?: number }).matched_artists;
          const dispatched = (fnData as { dispatched?: number }).dispatched;
          pushSummary = `Notified ${matched ?? 0} standby artists (${dispatched ?? 0} FCM push tokens dispatched).`;
        }
      } catch {
        // Realtime broadcast remains active even if Edge Function isn't deployed yet
      }

      await loadSupabaseData(curr.id);
      return { alert: data as SosAlert, pushSummary };
    },
    [mode, supabase, loadSupabaseData, syncFromDemo]
  );

  const claimSosAlert = useCallback(
    async (sosId: string): Promise<ClaimSosResult> => {
      const curr = profileRef.current;
      if (!curr || curr.role !== 'artist') {
        return { success: false, error: 'Only Artist accounts can claim SOS gigs.' };
      }

      if (mode === 'demo') {
        const state = await readDemoState();
        const target = state.sosAlerts.find((s) => s.id === sosId);
        if (!target) {
          return { success: false, error: 'SOS alert not found.' };
        }
        if (target.status !== 'open') {
          return {
            success: false,
            error: 'This urgent gig was already claimed by another artist.',
            status: target.status,
          };
        }

        const bookingId = makeUuid();
        const artistListing = state.artists.find((a) => a.artist_id === curr.id);
        state.sosAlerts = state.sosAlerts.map((s) =>
          s.id === sosId
            ? {
                ...s,
                status: 'claimed',
                claimed_by: curr.id,
                claimed_at: new Date().toISOString(),
                claimed_artist: curr,
                claimed_portfolio: artistListing,
              }
            : s
        );

        const newBooking: Booking = {
          id: bookingId,
          manager_id: target.manager_id,
          artist_id: curr.id,
          event_date: target.event_date,
          venue_address: target.venue_address,
          city: target.city,
          event_type: target.event_type,
          agreed_price: target.offered_price,
          notes: target.notes,
          status: 'confirmed',
          is_sos_booking: true,
          sos_alert_id: target.id,
          created_at: new Date().toISOString(),
          manager: target.manager || state.managerProfile,
          artist: curr,
          artist_portfolio: artistListing,
        };
        state.bookings = [newBooking, ...state.bookings];

        const introMessage: Message = {
          id: makeUuid(),
          sender_id: curr.id,
          receiver_id: target.manager_id,
          booking_id: bookingId,
          content: `🚨 SOS Gig Claimed! I have accepted your urgent ${target.required_category} request at ${target.venue_address}, ${target.city}. Let's confirm soundcheck & gate entry now!`,
          is_read: false,
          created_at: new Date().toISOString(),
        };
        state.messages = [...state.messages, introMessage];

        await writeDemoState(state);
        syncFromDemo(state);
        setIncomingUrgentSos(null);
        return {
          success: true,
          sos_id: target.id,
          booking_id: bookingId,
          manager_id: target.manager_id,
        };
      }

      if (!supabase) {
        return { success: false, error: 'Supabase unavailable.' };
      }

      // Atomic First-to-Claim PostgreSQL RPC (`FOR UPDATE` row lock)
      const { data, error } = await supabase.rpc('claim_sos_alert', {
        p_sos_id: sosId,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      const result = data as ClaimSosResult;
      if (result.success) {
        setIncomingUrgentSos(null);
        await loadSupabaseData(curr.id);
      }
      return result;
    },
    [mode, supabase, loadSupabaseData, syncFromDemo]
  );

  const expireSosAlert = useCallback(
    async (sosId: string) => {
      const curr = profileRef.current;
      if (!curr) return { error: 'Authentication required' };

      if (mode === 'demo') {
        const state = await readDemoState();
        state.sosAlerts = state.sosAlerts.map((s) =>
          s.id === sosId ? { ...s, status: 'expired' } : s
        );
        await writeDemoState(state);
        syncFromDemo(state);
        return {};
      }

      if (!supabase) return { error: 'Supabase unavailable' };
      const { error } = await supabase
        .from('sos_alerts')
        .update({ status: 'expired' })
        .eq('id', sosId);
      if (error) return { error: error.message };
      await loadSupabaseData(curr.id);
      return {};
    },
    [mode, supabase, loadSupabaseData, syncFromDemo]
  );

  const conversations = useMemo<ConversationThread[]>(() => {
    if (!profile) return [];
    const byPeer: Record<string, Message[]> = {};
    for (const msg of messages) {
      if (msg.sender_id !== profile.id && msg.receiver_id !== profile.id) {
        continue;
      }
      const peerId =
        msg.sender_id === profile.id ? msg.receiver_id : msg.sender_id;
      if (!byPeer[peerId]) byPeer[peerId] = [];
      byPeer[peerId].push(msg);
    }

    const artistById: Record<string, ArtistListing> = {};
    for (const a of artists) artistById[a.artist_id] = a;

    const threads: ConversationThread[] = Object.entries(byPeer).map(
      ([peerId, threadMessages]) => {
        const sorted = [...threadMessages].sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        const lastMessage = sorted[0];
        const unreadCount = sorted.filter(
          (m) => m.receiver_id === profile.id && !m.is_read
        ).length;
        const artistMatch = artistById[peerId];
        const managerMatch = managerProfilesById[peerId];
        const bookingMatch = bookings.find(
          (b) => b.manager_id === peerId || b.artist_id === peerId
        );

        const peer: Profile = artistMatch?.profile ??
          managerMatch ??
          (bookingMatch?.manager_id === peerId
            ? bookingMatch.manager
            : bookingMatch?.artist) ?? {
            id: peerId,
            role: profile.role === 'manager' ? 'artist' : 'manager',
            full_name: 'ShowWale Partner',
            phone: null,
            city: 'Punjab',
            avatar_url: null,
            created_at: lastMessage.created_at,
          };

        return {
          peer,
          peerStageName: artistMatch?.stage_name,
          peerCategory: artistMatch?.category,
          lastMessage,
          unreadCount,
          bookingId: lastMessage.booking_id,
        };
      }
    );

    return threads.sort(
      (a, b) =>
        new Date(b.lastMessage.created_at).getTime() -
        new Date(a.lastMessage.created_at).getTime()
    );
  }, [profile, messages, artists, managerProfilesById, bookings]);

  const unreadMessagesCount = useMemo(
    () =>
      conversations.reduce((sum, thread) => sum + thread.unreadCount, 0),
    [conversations]
  );

  const reviewsByArtist = useMemo(() => {
    const grouped: Record<string, Review[]> = {};
    for (const rev of reviews) {
      if (!grouped[rev.artist_id]) grouped[rev.artist_id] = [];
      grouped[rev.artist_id].push(rev);
    }
    return grouped;
  }, [reviews]);

  const value: ShowWaleContextValue = {
    mode,
    loading,
    syncError,
    clearSyncError: () => setSyncError(null),
    isAuthenticated: Boolean(profile),
    profile,
    artists,
    myPortfolio,
    bookings,
    sosAlerts,
    messages,
    conversations,
    unreadMessagesCount,
    reviewsByArtist,
    shortlistIds,
    incomingUrgentSos,
    pushStatus,
    dismissUrgentSos: () => setIncomingUrgentSos(null),
    refreshData,
    toggleShortlist,
    signInWithEmail,
    signUpWithEmail,
    sendPhoneOtp,
    verifyPhoneOtp,
    enterDemoAs,
    switchDemoRole,
    signOut,
    updateMyProfile,
    saveMyPortfolio,
    toggleAvailability,
    uploadProfileAvatar,
    uploadPortfolioMedia,
    deletePortfolioMedia,
    createBooking,
    updateBookingStatus,
    markBookingAdvancePaid,
    submitReview,
    submitArtistServiceFeedback,
    sendMessage,
    markThreadRead,
    createSosAlert,
    claimSosAlert,
    expireSosAlert,
    enablePushNotifications,
  };

  return (
    <ShowWaleContext.Provider value={value}>
      {children}
    </ShowWaleContext.Provider>
  );
}

export function useShowWale(): ShowWaleContextValue {
  const ctx = useContext(ShowWaleContext);
  if (!ctx) {
    throw new Error('useShowWale must be used within a ShowWaleProvider');
  }
  return ctx;
}
