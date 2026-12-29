import type { HeroStat } from "@/components/Hero";
import { baseUrl } from "./config";

const APP_STORE_LOOKUP = "https://itunes.apple.com/lookup?id=6771711191&country=lk";

async function read(url: string) {
  try {
    const response = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

/** Live totals for the home page. A number that cannot be read, or is zero, is left out. */
export async function getHomeStats(): Promise<HeroStat[]> {
  const [people, store, venues] = await Promise.all([
    read(`${baseUrl}/api/public-stats/`),
    read(APP_STORE_LOOKUP),
    read(`${baseUrl}/api/venues/discover/?page=1&per_page=1&limit=1000`),
  ]);
  const app = store?.results?.[0];
  return [
    people?.players > 0 && { value: people.players.toLocaleString("en"), label: "Players" },
    app?.userRatingCount > 0 && { value: `${app.averageUserRating.toFixed(1)} ★`, label: "App Store rating" },
    venues?.count > 0 && { value: venues.count.toLocaleString("en"), label: "Venues" },
  ].filter(Boolean) as HeroStat[];
}
