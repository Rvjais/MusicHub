import { useEffect, useState } from 'react';
import { toDayKey, type BusyDay } from '@showwale/shared';
import { getSupabaseClient } from '@/lib/supabase';

/** Busy days in the coming year, of one artist or of all of them. */
export function useBusyDays(enabled: boolean, artistId?: string): BusyDay[] {
  const [days, setDays] = useState<BusyDay[]>([]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase || !enabled) return;
    let mounted = true;
    const to = new Date();
    to.setFullYear(to.getFullYear() + 1);
    void supabase
      .rpc('artist_busy_days', {
        p_from: toDayKey(new Date()),
        p_to: toDayKey(to),
        ...(artistId ? { p_artist: artistId } : {}),
      })
      .then(({ data }) => {
        if (mounted && data) setDays(data as BusyDay[]);
      });
    return () => {
      mounted = false;
    };
  }, [enabled, artistId]);

  return days;
}
