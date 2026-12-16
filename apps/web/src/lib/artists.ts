import { createClient } from "@supabase/supabase-js";
import {
  DEMO_ARTIST_LISTINGS,
  type ArtistListing,
} from "@showwale/shared";

export function getAppLaunchUrl(path = "/"): string {
  const base =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:8081";
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalizedPath === "/" ? "" : normalizedPath}`;
}

export async function getFeaturedArtists(): Promise<{
  artists: ArtistListing[];
  source: "supabase" | "showcase";
}> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !anonKey || url.includes("your-project-ref")) {
    return { artists: DEMO_ARTIST_LISTINGS, source: "showcase" };
  }

  try {
    const supabase = createClient(url, anonKey);
    const { data, error } = await supabase
      .from("artist_portfolios")
      .select("*, profile:profiles!artist_id(*)")
      .eq("is_available", true)
      .order("rating_avg", { ascending: false })
      .limit(12);

    if (error || !data || data.length === 0) {
      return { artists: DEMO_ARTIST_LISTINGS, source: "showcase" };
    }

    return {
      artists: data as unknown as ArtistListing[],
      source: "supabase",
    };
  } catch {
    return { artists: DEMO_ARTIST_LISTINGS, source: "showcase" };
  }
}
