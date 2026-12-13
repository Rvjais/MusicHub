-- ============================================================================
-- ShowWale: Punjab Launch Seed Script (Optional sample data for staging/dev)
-- Note: Inserts auth.users entries directly for local Supabase CLI (`supabase db reset`).
-- Do NOT run in production with fixed UUIDs if auth users already exist.
-- ============================================================================

-- Sample UUIDs for Punjab Artists & Event Managers
DO $$
DECLARE
  v_mgr1 UUID := '11111111-1111-4111-8111-111111111101';
  v_art1 UUID := '22222222-2222-4222-8222-222222222201';
  v_art2 UUID := '22222222-2222-4222-8222-222222222202';
  v_art3 UUID := '22222222-2222-4222-8222-222222222203';
  v_art4 UUID := '22222222-2222-4222-8222-222222222204';
  v_art5 UUID := '22222222-2222-4222-8222-222222222205';
  v_art6 UUID := '22222222-2222-4222-8222-222222222206';
BEGIN
  -- Insert minimal auth.users records for local Supabase testing (password: ShowWale@2026)
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  VALUES
    (v_mgr1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'harpreet.events@showwale.in', crypt('ShowWale@2026', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"role":"manager","full_name":"Harpreet Singh Gill","city":"Ludhiana","phone":"+91 98140 11223"}', now(), now()),
    (v_art1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'diljit.sandhu@showwale.in', crypt('ShowWale@2026', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"role":"artist","full_name":"Gurpreet Sandhu","stage_name":"Sandhu Live","category":"Singer","city":"Ludhiana","phone":"+91 98761 44556"}', now(), now()),
    (v_art2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'dj.kiran@showwale.in', crypt('ShowWale@2026', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"role":"artist","full_name":"Kiranpreet Kaur","stage_name":"DJ Kiran B","category":"DJ","city":"Chandigarh","phone":"+91 98155 77889"}', now(), now()),
    (v_art3, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rooh.band@showwale.in', crypt('ShowWale@2026', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"role":"artist","full_name":"Arshdeep Verma","stage_name":"Rooh Sufi & Folk Collective","category":"Live Band","city":"Amritsar","phone":"+91 98550 22334"}', now(), now()),
    (v_art4, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sher.dhol@showwale.in', crypt('ShowWale@2026', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"role":"artist","full_name":"Baljit Singh","stage_name":"Sher-e-Punjab Dhol Squad","category":"Dhol Player","city":"Jalandhar","phone":"+91 99142 66778"}', now(), now()),
    (v_art5, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'jaspreet.bhangra@showwale.in', crypt('ShowWale@2026', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"role":"artist","full_name":"Jaspreet Cheema","stage_name":"Gabru Punjab De Bhangra Troupe","category":"Bhangra Group","city":"Patiala","phone":"+91 98780 99001"}', now(), now()),
    (v_art6, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'manpreet.comedy@showwale.in', crypt('ShowWale@2026', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"role":"artist","full_name":"Manpreet Sharma","stage_name":"Manpreet Unfiltered","category":"Stand-up Comedian","city":"Chandigarh","phone":"+91 98144 33221"}', now(), now())
  ON CONFLICT (id) DO NOTHING;

  -- Enrich artist portfolios (trigger already inserted base rows)
  UPDATE public.artist_portfolios SET
    bio = 'High-energy Punjabi folk, wedding Boliyan, and modern pop live act with full 6-piece touring crew across Malwa & Doaba.',
    experience_years = 8,
    base_charge = 55000,
    pricing_tiers = '[{"name":"Sangeet Unplugged (90 min)","price":38000},{"name":"Full Wedding Live Set (2.5 hrs)","price":55000},{"name":"Royal Reception + Sound","price":85000}]'::jsonb,
    event_types = ARRAY['Wedding', 'Sangeet', 'Corporate', 'Private Party'],
    cities_covered = ARRAY['Ludhiana', 'Chandigarh', 'Jalandhar', 'Patiala', 'Mohali'],
    media_urls = '[{"type":"video","url":"https://assets.mixkit.co/videos/4079/4079-720.mp4","title":"Imperial Manor Wedding Medley (Stage Reel)","thumbnail_url":"https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=900","format":"reel"},{"type":"image","url":"https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=900","title":"Ludhiana Palace Sangeet Night"},{"type":"image","url":"https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=900","title":"Live Stage Performance"}]'::jsonb,
    is_available = true,
    is_sos_available = true,
    is_verified = true,
    rating_avg = 4.95,
    review_count = 34
  WHERE artist_id = v_art1;

  UPDATE public.artist_portfolios SET
    bio = 'Chandigarh Sector-26 resident club DJ specializing in Punjabi commercial, Bhangra mashups, Afro-house, and cocktail after-parties.',
    experience_years = 6,
    base_charge = 32000,
    pricing_tiers = '[{"name":"Club / Cocktail Set (3 hrs)","price":32000},{"name":"Wedding Reception + LED Console","price":48000}]'::jsonb,
    event_types = ARRAY['Club Night', 'Wedding', 'Private Party', 'Corporate'],
    cities_covered = ARRAY['Chandigarh', 'Mohali', 'Ludhiana', 'Patiala'],
    media_urls = '[{"type":"video","url":"https://assets.mixkit.co/videos/4347/4347-720.mp4","title":"Sector 26 Late Night Drop (Reel)","thumbnail_url":"https://images.unsplash.com/photo-1571266028243-d220c6a8b0e5?w=900","format":"reel"},{"type":"image","url":"https://images.unsplash.com/photo-1571266028243-d220c6a8b0e5?w=900","title":"Sector 26 Console Live"},{"type":"image","url":"https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=900","title":"Wedding Afterparty"}]'::jsonb,
    is_available = true,
    is_sos_available = true,
    is_verified = true,
    rating_avg = 4.90,
    review_count = 27
  WHERE artist_id = v_art2;

  UPDATE public.artist_portfolios SET
    bio = 'Amritsar-based 5-piece Sufi, Qawwali, and Punjabi acoustic fusion ensemble famous for soulful Mehfil & Anand Karaj evening receptions.',
    experience_years = 10,
    base_charge = 65000,
    pricing_tiers = '[{"name":"Sufi Mehfil (2 hrs)","price":65000},{"name":"Grand Heritage Concert","price":95000}]'::jsonb,
    event_types = ARRAY['Wedding', 'Corporate', 'Private Party'],
    cities_covered = ARRAY['Amritsar', 'Jalandhar', 'Ludhiana', 'Chandigarh'],
    media_urls = '[{"type":"video","url":"https://assets.mixkit.co/videos/4191/4191-720.mp4","title":"Acoustic Rhythm & Sufi Session (Reel)","thumbnail_url":"https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=900","format":"reel"},{"type":"image","url":"https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=900","title":"Amritsar Heritage Mehfil"}]'::jsonb,
    is_available = true,
    is_sos_available = true,
    is_verified = true,
    rating_avg = 4.98,
    review_count = 41
  WHERE artist_id = v_art3;

  UPDATE public.artist_portfolios SET
    bio = '4-drummer royal Baraat & Jago dhol squad in traditional Punjabi attire with brass tumbi fusion for grand wedding entries.',
    experience_years = 12,
    base_charge = 18000,
    pricing_tiers = '[{"name":"2 Dholis Baraat Entry","price":12000},{"name":"4 Dholis + Tumbi Royal Squad","price":18000}]'::jsonb,
    event_types = ARRAY['Wedding', 'Sangeet', 'Private Party'],
    cities_covered = ARRAY['Jalandhar', 'Ludhiana', 'Amritsar', 'Phagwara', 'Chandigarh'],
    media_urls = '[{"type":"video","url":"https://assets.mixkit.co/videos/14084/14084-720.mp4","title":"Baraat Entrance Highlight (9:16 Reel)","thumbnail_url":"https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=900","format":"reel"},{"type":"image","url":"https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=900","title":"Baraat Dhol Entrance"}]'::jsonb,
    is_available = true,
    is_sos_available = true,
    is_verified = true,
    rating_avg = 4.88,
    review_count = 52
  WHERE artist_id = v_art4;

  UPDATE public.artist_portfolios SET
    bio = '8-member university-champion Bhangra & Giddha troupe bringing synchronized live dhol, chimta, and folk choreography to weddings & fests.',
    experience_years = 7,
    base_charge = 42000,
    pricing_tiers = '[{"name":"6-Dancer Flash Set","price":32000},{"name":"8-Dancer + Live Dhol Finale","price":42000}]'::jsonb,
    event_types = ARRAY['Wedding', 'Sangeet', 'Corporate'],
    cities_covered = ARRAY['Patiala', 'Ludhiana', 'Chandigarh', 'Bathinda'],
    media_urls = '[{"type":"video","url":"https://assets.mixkit.co/videos/4176/4176-720.mp4","title":"Patiala Stage Choreography (Reel)","thumbnail_url":"https://images.unsplash.com/photo-1504609813442-a8924e83f76e?w=900","format":"reel"},{"type":"image","url":"https://images.unsplash.com/photo-1504609813442-a8924e83f76e?w=900","title":"Patiala Cultural Showcase"}]'::jsonb,
    is_available = true,
    is_sos_available = true,
    is_verified = true,
    rating_avg = 4.92,
    review_count = 19
  WHERE artist_id = v_art5;

  UPDATE public.artist_portfolios SET
    bio = 'Bilingual Punjabi/Hindi clean corporate & wedding sangeet stand-up comic roasting families affectionately without crossing the line.',
    experience_years = 5,
    base_charge = 28000,
    pricing_tiers = '[{"name":"45-Min Corporate Comedy Set","price":28000},{"name":"Sangeet Host + Stand-up Special","price":40000}]'::jsonb,
    event_types = ARRAY['Corporate', 'Private Party', 'Club Night', 'Sangeet'],
    cities_covered = ARRAY['Chandigarh', 'Mohali', 'Ludhiana', 'Jalandhar'],
    media_urls = '[{"type":"video","url":"https://assets.mixkit.co/videos/33936/33936-720.mp4","title":"Stand-up Sangeet Special (9:16 Reel)","thumbnail_url":"https://images.unsplash.com/photo-1585699324551-f6c309eedeca?w=900","format":"reel"},{"type":"image","url":"https://images.unsplash.com/photo-1585699324551-f6c309eedeca?w=900","title":"Chandigarh Laugh Club"}]'::jsonb,
    is_available = true,
    is_sos_available = true,
    is_verified = true,
    rating_avg = 4.85,
    review_count = 16
  WHERE artist_id = v_art6;

  -- Sample booking & SOS alert
  INSERT INTO public.bookings (manager_id, artist_id, event_date, venue_address, city, event_type, agreed_price, notes, status, is_sos_booking)
  VALUES
    (v_mgr1, v_art1, now() + interval '5 days', 'Imperial Manor Resort, Ferozepur Road', 'Ludhiana', 'Wedding', 55000, 'Main Sangeet stage starts 8:30 PM sharp', 'confirmed', false),
    (v_mgr1, v_art1, now() - interval '14 days', 'Nirvana Luxury Hotel, Hambran Road', 'Ludhiana', 'Sangeet', 55000, 'Full 6-piece live Sangeet set.', 'completed', false),
    (v_mgr1, v_art4, now() + interval '12 days', 'Cabbana Resort & Spa, GT Road', 'Jalandhar', 'Wedding', 18000, 'Baraat arrival at 7:00 PM', 'pending', false)
  ON CONFLICT DO NOTHING;

  INSERT INTO public.sos_alerts (manager_id, required_category, city, venue_address, event_type, event_date, offered_price, notes, status)
  VALUES
    (v_mgr1, 'DJ', 'Ludhiana', 'Nirvana Luxury Hotel, Hambran Road', 'Sangeet', now() + interval '3 hours', 45000, 'Original DJ stuck on highway — urgent console + Punjabi/Bollywood set needed by 8 PM!', 'open')
  ON CONFLICT DO NOTHING;
END $$;
