export type UserRole = 'manager' | 'artist';
export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type SosStatus = 'open' | 'claimed' | 'expired';

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  phone: string | null;
  city: string;
  avatar_url: string | null;
  expo_push_token?: string | null;
  fcm_token?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface PricingTier {
  name: string;
  price: number;
  description?: string;
}

export interface MediaItem {
  type: 'image' | 'video';
  url: string;
  title?: string;
  thumbnail_url?: string;
  format?: 'reel' | 'standard';
}

/** Shown publicly, so it never holds the client's name, venue or fee. */
export interface CompletedEventItem {
  booking_id: string;
  event_type: string;
  city: string;
  event_date: string;
  is_sos_booking?: boolean;
  completed_at: string;
  manager_rating?: number;
  manager_feedback?: string;
  artist_rating?: number;
  artist_feedback?: string;
}

export interface ArtistPortfolio {
  id: string;
  artist_id: string;
  stage_name: string;
  category: string;
  /** Missing until migration 0008 has run. */
  subcategories?: string[];
  bio: string;
  experience_years: number;
  base_charge: number;
  pricing_tiers: PricingTier[];
  event_types: string[];
  cities_covered: string[];
  media_urls: MediaItem[];
  /** The banner at the top of the profile. Missing until migration 0014 has run. */
  cover_url?: string | null;
  /** Takes new bookings. Doesn't affect their reels. */
  is_available: boolean;
  /** Missing until migration 0012 has run. */
  show_reels?: boolean;
  is_sos_available: boolean;
  is_verified: boolean;
  rating_avg: number;
  review_count: number;
  completed_events?: CompletedEventItem[];
  created_at: string;
  updated_at?: string;
}

export interface ArtistListing extends ArtistPortfolio {
  profile: Profile;
}

export interface Booking {
  id: string;
  manager_id: string;
  artist_id: string;
  event_date: string;
  venue_address: string;
  city: string;
  event_type: string;
  agreed_price: number;
  notes?: string | null;
  status: BookingStatus;
  is_sos_booking: boolean;
  sos_alert_id?: string | null;
  advance_paid?: boolean;
  /** The price the artist asks for instead, until the manager answers. */
  artist_offer?: number | null;
  created_at: string;
  updated_at?: string;
  manager?: Profile;
  artist?: Profile;
  artist_portfolio?: ArtistPortfolio;
}

/** A day an artist can't take a new show. */
export interface BusyDay {
  artist_id: string;
  /** YYYY-MM-DD */
  day: string;
  /** Has a confirmed show, rather than being marked as busy. */
  has_show: boolean;
}

export interface VerificationRequest {
  id: string;
  artist_id: string;
  id_path: string;
  video_path: string;
  status: 'pending' | 'approved' | 'declined';
  reason: string | null;
  created_at: string;
}

export interface SosAlert {
  id: string;
  manager_id: string;
  required_category: string;
  city: string;
  venue_address: string;
  event_type: string;
  event_date: string;
  offered_price: number;
  notes?: string | null;
  status: SosStatus;
  claimed_by: string | null;
  claimed_at?: string | null;
  expires_at: string;
  created_at: string;
  manager?: Profile;
  claimed_artist?: Profile;
  claimed_portfolio?: ArtistPortfolio;
}

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  booking_id: string | null;
  content: string;
  is_read: boolean;
  created_at: string;
}

/** Likes, comments and saves of one reel or photo. */
export interface MediaStats {
  likes: number;
  comments: number;
  /** By the person using the app. */
  liked: boolean;
  saved: boolean;
}

export interface MediaComment {
  id: string;
  user_id: string;
  role: UserRole;
  name: string;
  avatar_url: string | null;
  content: string;
  created_at: string;
}

export interface Review {
  id: string;
  booking_id: string;
  manager_id: string;
  artist_id: string;
  rating: number;
  comment: string;
  reviewer_name?: string;
  reviewer_city?: string;
  created_at: string;
  manager?: Pick<Profile, 'id' | 'full_name' | 'city'>;
}

export interface ClaimSosResult {
  success: boolean;
  sos_id?: string;
  booking_id?: string;
  manager_id?: string;
  error?: string;
  status?: SosStatus;
}

export interface ConversationThread {
  peer: Profile;
  peerStageName?: string;
  peerCategory?: string;
  lastMessage: Message;
  unreadCount: number;
  bookingId?: string | null;
}

export type CallStatus =
  | 'ringing'
  | 'accepted'
  | 'declined'
  | 'cancelled'
  | 'missed'
  | 'ended';

/** A voice call between an event manager and an artist. */
export interface Call {
  id: string;
  caller_id: string;
  callee_id: string;
  status: CallStatus;
  answer_device: string | null;
  created_at: string;
  /** When the other person's phone began to ring. Missing until migration 0013 has run. */
  ringing_at?: string | null;
  answered_at: string | null;
  ended_at: string | null;
}
