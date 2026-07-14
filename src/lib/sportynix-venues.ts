import { getSportynixApiBaseUrl } from "@/lib/sportynix-auth";

export interface VenueSport {
  id: number;
  name: string;
  price?: number | string | null;
  image?: string | null;
  available?: boolean | null;
  facilities?: Array<{
    name: string;
    icon?: string | null;
    details?: Array<{ detail: string }> | string[];
  }>;
  discounts?: Array<{
    type: string;
    color: string;
  }>;
  average_rating?: number | null;
  reviews_count?: number | null;
  opening_hours?: Record<string, unknown> | null;
  blocked_slots?: Record<string, unknown> | null;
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
  description?: string | null;
  contact_number?: string | null;
  email_address?: string | null;
  website?: string | null;
  amenities?: unknown;
  cover_image?: string | null;
  gallery_images_json?: unknown;
}

export interface VenueDiscoveryResponse {
  count: number;
  locality_mode?: string | null;
  next: number | null;
  previous: number | null;
  results: VenueSummary[];
}

export interface VenueDetail extends VenueSummary {
  location?: string | null;
  complex_type?: string | null;
  county?: string | null;
  postal_code?: string | null;
  lat?: number | string | null;
  lng?: number | string | null;
  geohash?: string | null;
  status?: string | null;
  opening_hours?: Record<string, unknown> | null;
  blocked_slots?: Record<string, unknown> | null;
  social_links?: Record<string, unknown> | null;
  terms?: string | null;
  video_tour_url?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface DiscoverVenuesParams {
  accessToken?: string | null;
  featured?: boolean;
  lat?: number | null;
  limit?: number;
  lng?: number | null;
  page?: number;
  perPage?: number;
  radiusKm?: number;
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
  lat,
  limit = 6,
  lng,
  page = 1,
  perPage = 6,
  radiusKm = 25,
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

  if (typeof lat === "number" && typeof lng === "number") {
    url.searchParams.set("lat", String(lat));
    url.searchParams.set("lng", String(lng));
    url.searchParams.set("radius_km", String(radiusKm));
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

export async function getVenueDetail(venueId: number | string, accessToken?: string | null) {
  const response = await fetch(`${getSportynixApiBaseUrl()}/api/venues/${venueId}/`, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
  });

  const payload = (await response.json()) as VenueDetail | { error?: string; detail?: string };
  if (!response.ok) {
    const errorMessage =
      ("error" in payload && payload.error) ||
      ("detail" in payload && payload.detail) ||
      "Unable to load this venue right now.";
    throw new Error(errorMessage);
  }

  return payload as VenueDetail;
}
