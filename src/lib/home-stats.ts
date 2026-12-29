import { baseUrl } from "./config";

export type HomeStat = { id: "players" | "rating" | "venues" | "bookings"; value: string; label: string };
export type HomeStats = { list: HomeStat[]; rating: { average: string; count: number } | null };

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
export async function getHomeStats(): Promise<HomeStats> {
  const [people, store, venues] = await Promise.all([
    read(`${baseUrl}/api/public-stats/`),
    read(APP_STORE_LOOKUP),
    read(`${baseUrl}/api/venues/discover/?page=1&per_page=1&limit=1000`),
  ]);
  const app = store?.results?.[0];
  const rating = app?.userRatingCount > 0 ? { average: app.averageUserRating.toFixed(1), count: app.userRatingCount } : null;
  const total = (id: HomeStat["id"], count: unknown, label: string) =>
    typeof count === "number" && count > 0 && { id, value: count.toLocaleString("en"), label };
  const list = [
    total("players", people?.players, "Players"),
    rating && { id: "rating", value: `${rating.average} ★`, label: "App Store rating" },
    total("venues", venues?.count, "Venues"),
    total("bookings", people?.bookings_completed, "Bookings completed"),
  ].filter(Boolean) as HomeStat[];
  return { list, rating };
}
