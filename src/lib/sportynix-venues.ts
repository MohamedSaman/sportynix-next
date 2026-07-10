import { getSportynixApiBaseUrl } from "@/lib/sportynix-auth";

export interface VenueSport {
  id: number;
  name: string;
  price?: number | string | null;
  image?: string | null;
  available?: boolean | null;
}

export interface VenueGalleryImage {
  image_url?: string | null;
}

export interface VenueSummary {
  id: number;
  name: string;
  address?: string | null;
  city?: string | null;
  district?: string | null;
  city_name?: string | null;
  district_name?: string | null;
  rating?: number | string | null;
  reviews?: number | null;
  image_url?: string | null;
  venue_category?: string | null;
  is_featured?: boolean;
  distance_display?: string | null;
  gallery_images?: VenueGalleryImage[];
  sports?: VenueSport[];
}

export interface VenueDiscoveryResponse {
  count: number;
  locality_mode?: string | null;
  next: number | null;
  previous: number | null;
  results: VenueSummary[];
}

export interface DiscoverVenuesParams {
  accessToken?: string | null;
  featured?: boolean;
  limit?: number;
  page?: number;
  perPage?: number;
  search?: string;
  venueCategory?: "indoor" | "outdoor" | "";
}

export function toAbsoluteSportynixUrl(path?: string | null) {
  if (!path) {
    return null;
  }

  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return `${getSportynixApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

export async function discoverVenues({
  accessToken,
  featured = false,
  limit = 6,
  page = 1,
  perPage = 6,
  search = "",
  venueCategory = "",
}: DiscoverVenuesParams = {}) {
  const url = new URL(`${getSportynixApiBaseUrl()}/api/venues/discover/`);

  url.searchParams.set("page", String(page));
  url.searchParams.set("per_page", String(perPage));
  url.searchParams.set("limit", String(limit));

  if (search.trim()) {
    url.searchParams.set("search", search.trim());
  }

  if (featured) {
    url.searchParams.set("featured", "1");
  }

  if (venueCategory) {
    url.searchParams.set("venue_category", venueCategory);
  }

  let response: Response;

  try {
    response = await fetch(url.toString(), {
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
    });
  } catch {
    throw new Error("Unable to load indoor complexes right now.");
  }

  const payload = (await response.json()) as VenueDiscoveryResponse | { error?: string; detail?: string };
  if (!response.ok) {
    const errorMessage =
      ("error" in payload && payload.error) ||
      ("detail" in payload && payload.detail) ||
      "Unable to load indoor complexes right now.";
    throw new Error(errorMessage);
  }

  return payload as VenueDiscoveryResponse;
}
