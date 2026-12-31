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
import {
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
  setServerNotifies,
  subscribeToSosNotificationTaps,
} from '@/lib/notifications';
import { getPushState, onNewDeviceToken, turnOffPush, turnOnPush, type PushState } from '@/lib/push';
import { tr } from '@/lib/i18n';
import { markOwnBookingChange, notifyOther } from '@/lib/push/notify';
import { appWebUrl } from '@/lib/site';
import { getSupabaseClient } from '@/lib/supabase';

const UNAVAILABLE_MSG =
  "We can't reach MehfilAdda right now. Please try again in a little while.";

// Phone numbers and notification tokens are not readable through the API
// (migration 0006), so profile reads must name the public columns.
const PROFILE_COLS = 'id, role, full_name, city, avatar_url, created_at';

export interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  city: string;
  role: UserRole;
  stageName?: string;
  category?: string;
  subcategories?: string[];
  eventTypes?: string[];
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

interface ShowWaleContextValue {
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
  pushState: PushState;
  dismissUrgentSos: () => void;
  refreshData: () => Promise<void>;
  toggleShortlist: (artistId: string) => Promise<{ error?: string }>;
  signInWithEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signUpWithEmail: (
    input: SignUpInput
  ) => Promise<{ error?: string; needsVerification?: boolean }>;
  /** Sends the sign-up email again. */
  resendVerification: (email: string) => Promise<{ error?: string }>;
  sendPhoneOtp: (phone: string) => Promise<{ error?: string }>;
  verifyPhoneOtp: (
    phone: string,
    token: string,
    extra?: { fullName?: string; city?: string; role?: UserRole }
  ) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ error?: string }>;
  openRecoveryLink: (url: string) => Promise<{ error?: string }>;
  updatePassword: (password: string) => Promise<{ error?: string }>;
  deleteMyAccount: () => Promise<{ error?: string }>;
  loadArtistReviews: (artistId: string) => Promise<void>;
  updateMyProfile: (patch: Partial<Profile>) => Promise<{ error?: string }>;
  saveMyPortfolio: (patch: Partial<ArtistPortfolio>) => Promise<{ error?: string }>;
  toggleAvailability: (
    field: 'is_available' | 'show_reels',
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
  ) => Promise<{ item?: MediaItem; error?: string }>;
  deletePortfolioMedia: (
    item: MediaItem,
    currentMedia?: MediaItem[]
  ) => Promise<{ error?: string }>;
  /** Sets the banner at the top of the artist's profile; null removes it. */
  savePortfolioCover: (
    image: { uri: string; mimeType: string } | null
  ) => Promise<{ error?: string }>;
  createBooking: (input: CreateBookingInput) => Promise<{ booking?: Booking; error?: string }>;
  updateBookingStatus: (
    bookingId: string,
    status: BookingStatus
  ) => Promise<{ error?: string }>;
  markBookingAdvancePaid: (bookingId: string) => Promise<{ error?: string }>;
  /** Artist: ask for a different price than the one in the request. */
  makePriceOffer: (bookingId: string, price: number) => Promise<{ error?: string }>;
  /** Manager: accepting also confirms the booking. */
  answerPriceOffer: (booking: Booking, accept: boolean) => Promise<{ error?: string }>;
  /** Days (YYYY-MM-DD) the signed-in artist marked as busy. */
  busyDays: string[];
  setDayBusy: (day: string, busy: boolean) => Promise<{ error?: string }>;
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
  enablePushNotifications: () => Promise<void>;
}

const ShowWaleContext = createContext<ShowWaleContextValue | undefined>(undefined);

export function ShowWaleProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => getSupabaseClient(), []);
  const [loading, setLoading] = useState<boolean>(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [artists, setArtists] = useState<ArtistListing[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [sosAlerts, setSosAlerts] = useState<SosAlert[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [shortlistIds, setShortlistIds] = useState<string[]>([]);
  const [busyDays, setBusyDays] = useState<string[]>([]);
  const [managerProfilesById, setManagerProfilesById] = useState<
    Record<string, Profile>
  >({});
  const [incomingUrgentSos, setIncomingUrgentSos] = useState<SosAlert | null>(
    null
  );
  const [pushState, setPushState] = useState<PushState>('open-only');

  const profileRef = useRef<Profile | null>(null);
  const myPortfolioRef = useRef<ArtistListing | null>(null);
  const userLoadRef = useRef<{ id: string; promise: Promise<void> } | null>(null);
  const lastLoadRef = useRef<{ id: string; at: number } | null>(null);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  const refreshBookingsOnly = useCallback(
    async (userId: string) => {
      if (!supabase) return;
      const { data: bookingsData, error } = await supabase
        .from('bookings')
        .select(`*, manager:profiles!manager_id(${PROFILE_COLS}), artist:profiles!artist_id(${PROFILE_COLS})`)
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

  const mergeReviews = useCallback((rows: Review[]) => {
    const mapped = rows.map((r) => ({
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
    }));
    setReviews((prev) => {
      const byId = new Map(prev.map((r) => [r.id, r]));
      for (const r of mapped) byId.set(r.id, r);
      return [...byId.values()].sort((a, b) =>
        b.created_at.localeCompare(a.created_at)
      );
    });
  }, []);

  /** Reviews of one artist, fetched when their page opens. */
  const loadArtistReviews = useCallback(
    async (artistId: string) => {
      if (!supabase) return;
      const { data } = await supabase
        .from('reviews')
        .select('*, manager:profiles!manager_id(id, full_name, city)')
        .eq('artist_id', artistId)
        .order('created_at', { ascending: false })
        .limit(100);
      if (data) mergeReviews(data as unknown as Review[]);
    },
    [supabase, mergeReviews]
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
        phoneRes,
        busyRes,
      ] = await Promise.all([
        supabase
          .from('profiles')
          .select(PROFILE_COLS)
          .eq('id', userId)
          .maybeSingle(),
        supabase
          .from('artist_portfolios')
          .select(`*, profile:profiles!artist_id(${PROFILE_COLS})`)
          .order('rating_avg', { ascending: false }),
        supabase
          .from('bookings')
          .select(
            `*, manager:profiles!manager_id(${PROFILE_COLS}), artist:profiles!artist_id(${PROFILE_COLS})`
          )
          .or(`manager_id.eq.${userId},artist_id.eq.${userId}`)
          .order('event_date', { ascending: true }),
        supabase
          .from('sos_alerts')
          .select(
            `*, manager:profiles!manager_id(${PROFILE_COLS}), claimed_artist:profiles!claimed_by(${PROFILE_COLS})`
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
          .or(`manager_id.eq.${userId},artist_id.eq.${userId}`)
          .order('created_at', { ascending: false }),
        supabase
          .from('shortlists')
          .select('artist_id')
          .eq('manager_id', userId),
        supabase.rpc('get_my_phone'),
        supabase.from('artist_busy_dates').select('day').eq('artist_id', userId),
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

      let loadedProfile = profileRes.data
        ? ({ ...profileRes.data, phone: phoneRes.data ?? null } as Profile)
        : null;
      // Only when the row is really missing, not when the request failed.
      if (!loadedProfile && !profileRes.error) {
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
              'MehfilAdda User',
            phone: user.phone || user.user_metadata?.phone || null,
            city: user.user_metadata?.city || 'Ludhiana',
          };
          const { data: created } = await supabase
            .from('profiles')
            .insert(fallbackProfile)
            .select(PROFILE_COLS)
            .maybeSingle();
          loadedProfile = created
            ? ({ ...created, phone: fallbackProfile.phone ?? null } as Profile)
            : null;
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
      mergeReviews((reviewsRes.data ?? []) as unknown as Review[]);
      setShortlistIds(
        ((shortlistRes.data ?? []) as { artist_id: string }[]).map(
          (row) => row.artist_id
        )
      );
      setBusyDays(((busyRes.data ?? []) as { day: string }[]).map((row) => row.day));
      setManagerProfilesById((prev) => ({ ...prev, ...loadedManagers }));

      // Names of people who have only ever messaged, with no booking yet.
      const unnamed = new Set<string>();
      for (const m of (messagesRes.data ?? []) as Message[]) {
        const peerId = m.sender_id === userId ? m.receiver_id : m.sender_id;
        if (!portfolioByArtistId[peerId] && !loadedManagers[peerId]) unnamed.add(peerId);
      }
      if (unnamed.size > 0) {
        const { data: peers } = await supabase
          .from('profiles')
          .select(PROFILE_COLS)
          .in('id', [...unnamed]);
        const byId = Object.fromEntries(((peers ?? []) as Profile[]).map((p) => [p.id, p]));
        setManagerProfilesById((prev) => ({ ...prev, ...byId }));
      }
    },
    [supabase, mergeReviews]
  );

  // Sign-in and the auth listener both ask for the same user's data; share one
  // request instead of downloading everything twice.
  const loadUser = useCallback(
    (userId: string): Promise<void> => {
      if (userLoadRef.current?.id === userId) return userLoadRef.current.promise;
      const promise = loadSupabaseData(userId).finally(() => {
        userLoadRef.current = null;
        lastLoadRef.current = { id: userId, at: Date.now() };
      });
      userLoadRef.current = { id: userId, promise };
      return promise;
    },
    [loadSupabaseData]
  );

  const refreshData = useCallback(async () => {
    if (supabase && profileRef.current?.id) {
      await loadSupabaseData(profileRef.current.id);
    }
  }, [supabase, loadSupabaseData]);

  // Initial session hydration
  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      if (!supabase) {
        if (active) setLoading(false);
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user && active) {
        await loadUser(session.user.id);
      } else if (active) {
        // Load public artist catalog even before auth
        const { data: publicArtists } = await supabase
          .from('artist_portfolios')
          .select(`*, profile:profiles!artist_id(${PROFILE_COLS})`)
          .order('rating_avg', { ascending: false });
        if (publicArtists && publicArtists.length > 0 && active) {
          setArtists(publicArtists as unknown as ArtistListing[]);
        }
      }

      if (active) setLoading(false);
    }

    init();

    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const { data: authSub } = supabase.auth.onAuthStateChange(
      (event, session) => {
        // init() above already handles the session found at start-up.
        if (!active || event === 'INITIAL_SESSION') return;
        if (session?.user) {
          if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') return;
          const userId = session.user.id;
          // Deferred: calling Supabase inside this callback can deadlock it.
          setTimeout(() => {
            const last = lastLoadRef.current;
            const fresh =
              last?.id === userId && Date.now() - last.at < 30_000;
            if (active && !fresh) void loadUser(userId);
          }, 0);
        } else {
          lastLoadRef.current = null;
          setProfile(null);
          setShortlistIds([]);
          setBusyDays([]);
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
  }, [supabase, loadUser]);

  // Supabase Realtime Subscriptions for messages, sos_alerts, and bookings
  useEffect(() => {
    if (!supabase || !profile?.id) return;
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
                .select(PROFILE_COLS)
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
  }, [supabase, profile?.id, refreshBookingsOnly]);

  // Phones freeze apps in the background within seconds, which kills the live
  // connection without telling the app. Start a new one when the person returns.
  useEffect(() => {
    if (!supabase || !profile?.id) return;
    let leftAt: number | null = null;
    const listener = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        leftAt ??= Date.now();
        return;
      }
      const away = leftAt ? Date.now() - leftAt : 0;
      leftAt = null;
      if (away < (Platform.OS === 'web' ? 60_000 : 5_000)) return;
      void Promise.resolve(supabase.realtime.disconnect()).then(() =>
        supabase.realtime.connect()
      );
      void refreshData();
    });
    return () => listener.remove();
  }, [supabase, profile?.id, refreshData]);

  // Deep-link Android / iOS SOS notification taps straight into Artist Radar
  useEffect(() => {
    const unsubscribe = subscribeToSosNotificationTaps((sosId) => {
      const existing = sosAlerts.find((s) => s.id === sosId);
      if (existing && existing.status === 'open') {
        setIncomingUrgentSos(existing);
      } else if (supabase) {
        void supabase
          .from('sos_alerts')
          .select(`*, manager:profiles!manager_id(${PROFILE_COLS})`)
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
  }, [sosAlerts, supabase]);

  const myPortfolio = useMemo(() => {
    if (!profile || profile.role !== 'artist') return null;
    return artists.find((a) => a.artist_id === profile.id) ?? null;
  }, [artists, profile]);

  useEffect(() => {
    myPortfolioRef.current = myPortfolio;
  }, [myPortfolio]);

  const applyPushState = useCallback((state: PushState) => {
    setPushState(state);
    setServerNotifies(state === 'on');
  }, []);

  /** Shows the phone's or browser's own permission question. */
  const enablePushNotifications = useCallback(async () => {
    const userId = profileRef.current?.id;
    if (!supabase || !userId) return;
    applyPushState(await turnOnPush(supabase, userId, true));
  }, [supabase, applyPushState]);

  // Signed in: register this device if notifications are already allowed. The
  // permission itself is only asked for from NotificationPrompt or settings.
  useEffect(() => {
    if (!supabase || !profile?.id) return;
    let mounted = true;
    void turnOnPush(supabase, profile.id, false)
      .then((state) => {
        if (mounted) applyPushState(state);
      })
      .catch(() => {});
    // The permission may have been changed in the phone's settings.
    const listener = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      void getPushState()
        // Allowed but not registered: try again instead of staying that way.
        .then((next) => (next === 'open-only' ? turnOnPush(supabase, profile.id, false) : next))
        .then((next) => {
          if (mounted) applyPushState(next);
        })
        .catch(() => {});
    });
    const stopTokens = onNewDeviceToken(() => {
      void turnOnPush(supabase, profile.id, false).catch(() => {});
    });
    return () => {
      mounted = false;
      stopTokens();
      listener.remove();
    };
  }, [profile?.id, supabase, applyPushState]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!supabase) {
        return { error: UNAVAILABLE_MSG };
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) return { error: error.message };
      if (data.user) {
        await loadUser(data.user.id);
      }
      return {};
    },
    [supabase, loadUser]
  );

  const signUpWithEmail = useCallback(
    async (input: SignUpInput): Promise<{ error?: string; needsVerification?: boolean }> => {
      if (!supabase) {
        return { error: UNAVAILABLE_MSG };
      }
      const normalizedPhone = normalizeIndianPhone(input.phone);
      const { data, error } = await supabase.auth.signUp({
        email: input.email.trim(),
        password: input.password,
        options: {
          emailRedirectTo: appWebUrl('/email-verification'),
          data: {
            role: input.role,
            full_name: input.fullName.trim(),
            phone: normalizedPhone,
            city: input.city,
            stage_name: input.stageName?.trim() || input.fullName.trim(),
            category: input.category || 'Singer',
            subcategories: input.subcategories ?? [],
            event_types: input.eventTypes ?? [],
          },
        },
      });
      if (error) return { error: error.message };
      if (data.user && data.session) {
        await loadUser(data.user.id);
      } else if (data.user && !data.session) {
        return { needsVerification: true };
      }
      return {};
    },
    [supabase, loadUser]
  );

  const sendPhoneOtp = useCallback(
    async (phone: string) => {
      if (!supabase) {
        return { error: UNAVAILABLE_MSG };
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
        return { error: UNAVAILABLE_MSG };
      }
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

  const signOut = useCallback(async () => {
    setIncomingUrgentSos(null);
    if (supabase) {
      const userId = profileRef.current?.id;
      if (userId) await turnOffPush(supabase, userId).catch(() => {});
      await supabase.auth.signOut();
    }
    setProfile(null);
  }, [supabase]);

  const resendVerification = useCallback(
    async (email: string) => {
      if (!supabase) return { error: UNAVAILABLE_MSG };
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: { emailRedirectTo: appWebUrl('/email-verification') },
      });
      if (!error) return {};
      return {
        error:
          error.status === 429
            ? 'Please wait a minute before asking for another link.'
            : "Couldn't send the link. Please try again.",
      };
    },
    [supabase]
  );

  const requestPasswordReset = useCallback(
    async (email: string) => {
      if (!supabase) return { error: UNAVAILABLE_MSG };
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: appWebUrl('/reset-password'),
      });
      return error ? { error: error.message } : {};
    },
    [supabase]
  );

  /** Android/iOS: turn the tokens in an emailed link into a session. */
  const openRecoveryLink = useCallback(
    async (url: string) => {
      if (!supabase) return { error: UNAVAILABLE_MSG };
      const params = new URLSearchParams(url.split('#')[1] ?? '');
      const access_token = params.get('access_token');
      const refresh_token = params.get('refresh_token');
      if (!access_token || !refresh_token) return { error: 'Link expired' };
      const { data, error } = await supabase.auth.setSession({
        access_token,
        refresh_token,
      });
      if (error) return { error: error.message };
      if (data.user) await loadUser(data.user.id);
      return {};
    },
    [supabase, loadUser]
  );

  const updatePassword = useCallback(
    async (password: string) => {
      if (!supabase) return { error: UNAVAILABLE_MSG };
      const { error } = await supabase.auth.updateUser({ password });
      return error ? { error: error.message } : {};
    },
    [supabase]
  );

  const deleteMyAccount = useCallback(async () => {
    const curr = profileRef.current;
    if (!curr) return { error: 'Not signed in' };
    if (!supabase) return { error: UNAVAILABLE_MSG };

    const { error } = await supabase.rpc('delete_my_account');
    if (error) return { error: error.message };

    // The account is gone; now clear its uploads. The current sign-in token
    // stays valid for storage until it expires.
    for (const bucket of ['avatars', 'portfolios', 'verification']) {
      const { data: files } = await supabase.storage
        .from(bucket)
        .list(curr.id, { limit: 1000 });
      if (files?.length) {
        await supabase.storage
          .from(bucket)
          .remove(files.map((file) => `${curr.id}/${file.name}`));
      }
    }
    await supabase.auth.signOut({ scope: 'local' });
    setProfile(null);
    return {};
  }, [supabase]);

  const updateMyProfile = useCallback(
    async (patch: Partial<Profile>) => {
      const curr = profileRef.current;
      if (!curr) return { error: 'Not signed in' };

      if (!supabase) return { error: UNAVAILABLE_MSG };
      const { error } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', curr.id);
      if (error) return { error: error.message };
      await loadSupabaseData(curr.id);
      return {};
    },
    [supabase, loadSupabaseData]
  );

  const saveMyPortfolio = useCallback(
    async (patch: Partial<ArtistPortfolio>) => {
      const curr = profileRef.current;
      if (!curr || curr.role !== 'artist') {
        return { error: 'Artist account required' };
      }

      if (!supabase) return { error: UNAVAILABLE_MSG };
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
    [supabase, artists, loadSupabaseData]
  );

  const toggleAvailability = useCallback(
    async (field: 'is_available' | 'show_reels', value: boolean) => {
      return saveMyPortfolio({ [field]: value });
    },
    [saveMyPortfolio]
  );

  const uploadProfileAvatar = useCallback(
    async (uri: string, mimeType: string) => {
      const curr = profileRef.current;
      if (!curr) return { error: 'Not signed in' };

      if (!supabase) return { error: UNAVAILABLE_MSG };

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
    [supabase, updateMyProfile]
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

      if (!supabase) return { error: UNAVAILABLE_MSG };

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
        const saved = await saveMyPortfolio({
          media_urls: [newItem, ...baseMedia],
        });
        if (saved.error) {
          // Nothing points to these files, so don't leave them behind.
          await supabase.storage
            .from('portfolios')
            .remove([objectPath, `${curr.id}/thumb-${ts}.jpg`]);
          return { error: saved.error };
        }

        return { item: newItem };
      } catch (err) {
        return {
          error: err instanceof Error ? err.message : 'Media upload failed',
        };
      }
    },
    [supabase, myPortfolio, saveMyPortfolio]
  );

  const deletePortfolioMedia = useCallback(
    async (item: MediaItem, currentMedia?: MediaItem[]) => {
      const curr = profileRef.current;
      if (!curr || curr.role !== 'artist') {
        return { error: 'Artist account required' };
      }

      if (supabase) {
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
    [supabase, myPortfolio, saveMyPortfolio]
  );

  const savePortfolioCover = useCallback(
    async (image: { uri: string; mimeType: string } | null) => {
      const curr = profileRef.current;
      if (!curr || curr.role !== 'artist') {
        return { error: 'Artist account required' };
      }
      if (!supabase) return { error: UNAVAILABLE_MSG };

      const bucket = supabase.storage.from('portfolios');
      const previous = myPortfolio?.cover_url;
      let objectPath: string | null = null;
      let publicUrl: string | null = null;

      try {
        if (image) {
          const payload = await readValidatedUploadBuffer(image.uri, MAX_IMAGE_UPLOAD_BYTES);
          if (payload.error || !payload.buffer) {
            return { error: payload.error || 'Could not validate media file.' };
          }
          const ext = image.mimeType.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
          objectPath = `${curr.id}/cover-${Date.now()}.${ext}`;
          const { error: uploadError } = await bucket.upload(objectPath, payload.buffer, {
            contentType: image.mimeType,
            upsert: false,
          });
          if (uploadError) return { error: uploadError.message };
          publicUrl = bucket.getPublicUrl(objectPath).data.publicUrl;
        }

        const saved = await saveMyPortfolio({ cover_url: publicUrl });
        if (saved.error) {
          // Nothing points to the new file, so don't leave it behind.
          if (objectPath) await bucket.remove([objectPath]);
          return { error: saved.error };
        }

        const previousPath = previous
          ? extractStoragePathFromPublicUrl(previous, 'portfolios')
          : null;
        if (previousPath?.startsWith(`${curr.id}/`)) void bucket.remove([previousPath]);
        return {};
      } catch (err) {
        return { error: err instanceof Error ? err.message : 'Media upload failed' };
      }
    },
    [supabase, myPortfolio, saveMyPortfolio]
  );

  const toggleShortlist = useCallback(
    async (artistId: string) => {
      const curr = profileRef.current;
      if (!curr) return { error: 'Sign in to shortlist artists.' };
      const exists = shortlistIds.includes(artistId);

      if (!supabase) return { error: UNAVAILABLE_MSG };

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
    [supabase, shortlistIds]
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

      if (!supabase) return { error: UNAVAILABLE_MSG };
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
      markOwnBookingChange((data as Booking).id);
      notifyOther(supabase, 'booking', (data as Booking).id);
      await refreshBookingsOnly(curr.id);
      return { booking: data as Booking };
    },
    [supabase, bookings, refreshBookingsOnly]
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
          error: tr('Cannot change booking from {0} to {1}.', tr(target.status), tr(status)),
        };
      }

      if (!supabase) return { error: UNAVAILABLE_MSG };
      markOwnBookingChange(bookingId);
      const { error } = await supabase
        .from('bookings')
        .update({ status })
        .eq('id', bookingId);
      if (error) return { error: error.message };
      notifyOther(supabase, 'booking', bookingId);
      if (status === 'completed') {
        await loadSupabaseData(curr.id);
      } else {
        await refreshBookingsOnly(curr.id);
      }
      return {};
    },
    [supabase, bookings, loadSupabaseData, refreshBookingsOnly]
  );

  const markBookingAdvancePaid = useCallback(
    async (bookingId: string) => {
      const curr = profileRef.current;
      if (!curr) return { error: 'Authentication required' };

      if (!supabase) return { error: UNAVAILABLE_MSG };
      markOwnBookingChange(bookingId);
      const { error } = await supabase
        .from('bookings')
        .update({ advance_paid: true })
        .eq('id', bookingId);
      if (error) return { error: error.message };
      notifyOther(supabase, 'booking', bookingId);
      await refreshBookingsOnly(curr.id);
      return {};
    },
    [supabase, refreshBookingsOnly]
  );

  const makePriceOffer = useCallback(
    async (bookingId: string, price: number) => {
      const curr = profileRef.current;
      if (!curr) return { error: 'Authentication required' };
      if (!supabase) return { error: UNAVAILABLE_MSG };
      const { error } = await supabase.rpc('make_price_offer', {
        p_booking: bookingId,
        p_price: price,
      });
      if (!error) notifyOther(supabase, 'booking', bookingId);
      await refreshBookingsOnly(curr.id);
      return error ? { error: error.message } : {};
    },
    [supabase, refreshBookingsOnly]
  );

  const answerPriceOffer = useCallback(
    async (booking: Booking, accept: boolean) => {
      const curr = profileRef.current;
      if (!curr) return { error: 'Authentication required' };
      if (!supabase) return { error: UNAVAILABLE_MSG };
      markOwnBookingChange(booking.id);
      const { error } = await supabase.rpc('answer_price_offer', {
        p_booking: booking.id,
        p_price: booking.artist_offer,
        p_accept: accept,
      });
      if (!error) {
        notifyOther(supabase, 'booking', booking.id, accept ? {} : { offer: 'declined' });
      }
      await refreshBookingsOnly(curr.id);
      return error ? { error: error.message } : {};
    },
    [supabase, refreshBookingsOnly]
  );

  const setDayBusy = useCallback(
    async (day: string, busy: boolean) => {
      const curr = profileRef.current;
      if (!curr) return { error: 'Authentication required' };
      if (!supabase) return { error: UNAVAILABLE_MSG };
      const mark = (on: boolean) =>
        setBusyDays((prev) => (on ? [...new Set([...prev, day])] : prev.filter((d) => d !== day)));
      // Shown at once, and put back if saving fails.
      mark(busy);
      const table = supabase.from('artist_busy_dates');
      const { error } = busy
        ? await table.insert({ artist_id: curr.id, day })
        : await table.delete().eq('artist_id', curr.id).eq('day', day);
      // 23505: it was already saved, for example from another phone.
      if (error && error.code !== '23505') {
        mark(!busy);
        return { error: error.message };
      }
      return {};
    },
    [supabase]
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

      if (!supabase) return { error: UNAVAILABLE_MSG };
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
    [supabase, loadSupabaseData]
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

      if (!supabase) return { error: UNAVAILABLE_MSG };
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
    [supabase, loadSupabaseData]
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

      if (!supabase) return { error: UNAVAILABLE_MSG };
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
        notifyOther(supabase, 'message', (data as Message).id);
      }
      return {};
    },
    [supabase]
  );

  const markThreadRead = useCallback(
    async (peerId: string) => {
      const curr = profileRef.current;
      if (!curr) return;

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
    [supabase]
  );

  const createSosAlert = useCallback(
    async (input: CreateSosInput) => {
      const curr = profileRef.current;
      if (!curr || curr.role !== 'manager') {
        return { error: 'Only Event Managers can trigger an SOS broadcast' };
      }

      if (!supabase) return { error: UNAVAILABLE_MSG };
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
        .select(`*, manager:profiles!manager_id(${PROFILE_COLS})`)
        .single();

      if (error || !data) {
        return { error: error?.message || 'Failed to broadcast SOS alert' };
      }

      let pushSummary = 'Your SOS is live. Artists using the app can see it now.';
      try {
        const { data: fnData } = await supabase.functions.invoke(
          'send-sos-push',
          {
            body: { sos_alert_id: (data as SosAlert).id },
          }
        );
        if (fnData && typeof fnData === 'object') {
          const notified = (fnData as { notified?: number }).notified;
          if (notified) {
            pushSummary = tr('Your SOS is live. People alerted: {0}', notified);
          }
        }
      } catch {
        // Realtime broadcast remains active even if Edge Function isn't deployed yet
      }

      await loadSupabaseData(curr.id);
      return { alert: data as SosAlert, pushSummary };
    },
    [supabase, loadSupabaseData]
  );

  const claimSosAlert = useCallback(
    async (sosId: string): Promise<ClaimSosResult> => {
      const curr = profileRef.current;
      if (!curr || curr.role !== 'artist') {
        return { success: false, error: 'Only Artist accounts can claim SOS shows.' };
      }

      if (!supabase) {
        return { success: false, error: UNAVAILABLE_MSG };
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
        if (result.booking_id) {
          markOwnBookingChange(result.booking_id);
          notifyOther(supabase, 'booking', result.booking_id);
        }
        await loadSupabaseData(curr.id);
      }
      return result;
    },
    [supabase, loadSupabaseData]
  );

  const expireSosAlert = useCallback(
    async (sosId: string) => {
      const curr = profileRef.current;
      if (!curr) return { error: 'Authentication required' };

      if (!supabase) return { error: UNAVAILABLE_MSG };
      const { error } = await supabase
        .from('sos_alerts')
        .update({ status: 'expired' })
        .eq('id', sosId);
      if (error) return { error: error.message };
      await loadSupabaseData(curr.id);
      return {};
    },
    [supabase, loadSupabaseData]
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
            full_name: 'MehfilAdda Partner',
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
    pushState,
    dismissUrgentSos: () => setIncomingUrgentSos(null),
    refreshData,
    toggleShortlist,
    signInWithEmail,
    signUpWithEmail,
    resendVerification,
    sendPhoneOtp,
    verifyPhoneOtp,
    signOut,
    requestPasswordReset,
    openRecoveryLink,
    updatePassword,
    deleteMyAccount,
    loadArtistReviews,
    updateMyProfile,
    saveMyPortfolio,
    toggleAvailability,
    uploadProfileAvatar,
    uploadPortfolioMedia,
    deletePortfolioMedia,
    savePortfolioCover,
    createBooking,
    updateBookingStatus,
    markBookingAdvancePaid,
    makePriceOffer,
    answerPriceOffer,
    busyDays,
    setDayBusy,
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
