import { createClient } from "@supabase/supabase-js";
import type { ArtistListing } from "@showwale/shared";

export function getAppLaunchUrl(path = "/"): string {
  const base =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    (process.env.NODE_ENV === "production" ? "/app" : "http://localhost:8081");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalizedPath === "/" ? "" : normalizedPath}`;
}

/** Live artists only. Returns none if the database is empty or unreachable. */
export async function getFeaturedArtists(): Promise<ArtistListing[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !anonKey || url.includes("your-project-ref")) {
    return [];
  }

  try {
    const supabase = createClient(url, anonKey);
    const { data, error } = await supabase
      .from("artist_portfolios")
      .select("*, profile:profiles!artist_id(id, role, full_name, city, avatar_url, created_at)")
      .eq("is_available", true)
      .order("rating_avg", { ascending: false })
      .limit(12);

    if (error || !data) {
      return [];
    }

    return data as unknown as ArtistListing[];
  } catch {
    return [];
  }
}
