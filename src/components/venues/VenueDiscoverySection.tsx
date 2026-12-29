"use client";
/* eslint-disable @next/next/no-img-element */

import { startTransition, useDeferredValue, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, MapPin, Navigation, Search, Sparkles, Star } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useVenueGeolocation } from "@/components/venues/useVenueGeolocation";
import { discoverVenues, toAbsoluteSportynixUrl, type VenueSummary } from "@/lib/sportynix-venues";

type DiscoveryMode = "featured" | "all" | "indoor" | "outdoor";

interface VenueDiscoverySectionProps {
  ctaHref?: string;
  ctaLabel?: string;
  description: string;
  eyebrow?: string;
  title: string;
}

const filters: Array<{ label: string; value: DiscoveryMode }> = [
  { label: "Featured", value: "featured" },
  { label: "All", value: "all" },
  { label: "Indoor", value: "indoor" },
  { label: "Outdoor", value: "outdoor" },
];

const currencyFormatter = new Intl.NumberFormat("en-LK", {
  maximumFractionDigits: 0,
});

function getVenueImage(venue: VenueSummary) {
  return (
    toAbsoluteSportynixUrl(venue.image_url) ||
    toAbsoluteSportynixUrl(venue.gallery_images?.[0]?.image_url) ||
    toAbsoluteSportynixUrl(venue.sports?.find((sport) => sport.image)?.image) ||
    null
  );
}

function getVenueLocation(venue: VenueSummary) {
  const parts = [
    venue.city_name || venue.city,
    venue.district_name || venue.district,
  ].filter(Boolean);

  if (parts.length > 0) {
    return parts.join(", ");
  }

  return venue.address || "Sri Lanka";
}

function formatSportPrice(price?: number | string | null) {
  const numericPrice = typeof price === "string" ? Number(price) : price;
  if (typeof numericPrice !== "number" || Number.isNaN(numericPrice)) {
    return null;
  }

  return `LKR ${currencyFormatter.format(numericPrice)}`;
}

export default function VenueDiscoverySection({
  ctaHref = "/dashboard",
  ctaLabel = "Open dashboard",
  description,
  eyebrow = "Live venue catalog",
  title,
}: VenueDiscoverySectionProps) {
  const { accessToken } = useAuth();
  const [mode, setMode] = useState<DiscoveryMode>("featured");
  const [query, setQuery] = useState("");
  const [venues, setVenues] = useState<VenueSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);
  const { coordinates, errorMessage: locationError, requestLocation, status } = useVenueGeolocation(true);

  useEffect(() => {
    let isMounted = true;

    const loadVenues = async () => {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const response = await discoverVenues({
          accessToken,
          featured: mode === "featured" || status !== "granted",
          lat: coordinates?.lat ?? null,
          limit: 6,
          lng: coordinates?.lng ?? null,
          page: 1,
          perPage: 6,
          radiusKm: 30,
          search: deferredQuery,
          venueCategory: mode === "indoor" || mode === "outdoor" ? mode : "",
        });

        if (!isMounted) {
          return;
        }

        startTransition(() => {
          setVenues(response.results);
        });
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setErrorMessage(error instanceof Error ? error.message : "Unable to load indoor complexes right now.");
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadVenues();

    return () => {
      isMounted = false;
    };
  }, [accessToken, coordinates?.lat, coordinates?.lng, deferredQuery, mode, status]);

  return (
    <section className="bg-[#0F172A] py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-2xl shadow-black/20 backdrop-blur lg:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/10 px-4 py-1.5 text-sm font-semibold text-[var(--brand-primary)]">
                <Sparkles className="h-4 w-4" />
                {eyebrow}
              </span>
              <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h2>
              <p className="mt-4 text-base leading-7 text-slate-300">{description}</p>
            </div>

            <Link
              href={ctaHref}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/10 bg-black/20 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              {ctaLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <label className="flex items-center gap-3 rounded-[1.4rem] border border-white/10 bg-[#0A0F1C]/80 px-4 py-3">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by venue, city, or district"
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              />
            </label>

            <div className="flex flex-wrap gap-2">
              {filters.map((filter) => {
                const isActive = mode === filter.value;
                return (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => setMode(filter.value)}
                    className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                      isActive
                        ? "bg-[var(--brand-primary)] text-[#0F172A]"
                        : "border border-white/10 bg-black/20 text-slate-200 hover:bg-white/10"
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-400">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/20 px-3 py-1.5">
              <Navigation className="h-4 w-4 text-[var(--brand-primary)]" />
              {status === "granted"
                ? "Showing nearby venues"
                : status === "requesting"
                  ? "Checking location permission"
                  : "Showing featured venues"}
            </span>
            {(status === "denied" || status === "unsupported" || status === "error") ? (
              <button
                type="button"
                onClick={requestLocation}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/10 px-3 py-1.5 font-semibold text-[var(--brand-primary)] transition-colors hover:bg-[var(--brand-primary)]/20"
              >
                Enable location
              </button>
            ) : null}
          </div>

          {locationError ? (
            <div className="rounded-[1.5rem] border border-amber-500/20 bg-amber-500/10 px-4 py-4 text-sm text-amber-200">
              {locationError}
            </div>
          ) : null}

          {errorMessage ? (
            <div className="rounded-[1.5rem] border border-red-500/20 bg-red-500/10 px-4 py-4 text-sm text-red-200">
              {errorMessage}
            </div>
          ) : null}

          {isLoading ? (
            <div className="flex min-h-56 items-center justify-center rounded-[1.5rem] border border-white/10 bg-[#0A0F1C]/70">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-primary)]" />
            </div>
          ) : venues.length === 0 ? (
            <div className="rounded-[1.5rem] border border-white/10 bg-[#0A0F1C]/70 px-6 py-12 text-center">
              <p className="text-lg font-semibold text-white">No complexes matched this search.</p>
              <p className="mt-2 text-sm text-slate-400">Try a different venue name, city, district, or filter.</p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {venues.map((venue) => {
                const venueImage = getVenueImage(venue);
                const location = getVenueLocation(venue);

                return (
                  <article
                    key={venue.id}
                    className="overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#0A0F1C]/80 transition-transform duration-300 hover:-translate-y-1"
                  >
                    <div className="relative h-52 overflow-hidden bg-[radial-gradient(circle_at_top,rgba(34,168,86,0.2),transparent_55%),#111827]">
                      {venueImage ? (
                        <img
                          src={venueImage}
                          alt={venue.name}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm font-semibold text-slate-400">
                          No venue image
                        </div>
                      )}

                      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
                        <span className="rounded-full bg-black/60 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-white">
                          {venue.venue_category || "Venue"}
                        </span>
                        {venue.is_featured ? (
                          <span className="rounded-full bg-[var(--brand-primary)] px-3 py-1 text-xs font-semibold text-[#0F172A]">
                            Featured
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="p-6">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <Link href={`/complexes/${venue.id}`} className="text-xl font-semibold text-white transition-colors hover:text-[var(--brand-primary)]">
                            {venue.name}
                          </Link>
                          <p className="mt-2 flex items-center gap-2 text-sm text-slate-400">
                            <MapPin className="h-4 w-4 text-[var(--brand-primary)]" />
                            {location}
                          </p>
                        </div>

                        {venue.rating ? (
                          <div className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/20 px-3 py-1 text-sm text-slate-200">
                            <Star className="h-4 w-4 fill-[#FACC15] text-[#FACC15]" />
                            {venue.rating}
                          </div>
                        ) : null}
                      </div>

                      <div className="mt-5 flex flex-wrap gap-2">
                        {venue.sports?.slice(0, 3).map((sport) => (
                          <span
                            key={sport.id}
                            className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200"
                          >
                            {sport.name}
                            {formatSportPrice(sport.price) ? ` - ${formatSportPrice(sport.price)}` : ""}
                          </span>
                        ))}
                      </div>

                      <div className="mt-6 flex flex-col gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="text-sm text-slate-400">
                          {venue.distance_display || `${venue.reviews ?? 0} reviews`}
                        </div>
                        {accessToken ? (
                          <Link
                            href={`/complexes/${venue.id}/book`}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--brand-primary)] px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#00B8E6] sm:w-auto"
                          >
                            Book now
                            <ArrowRight className="h-4 w-4" />
                          </Link>
                        ) : (
                          <Link
                            href={`/auth/sign-in?next=${encodeURIComponent(`/complexes/${venue.id}/book`)}`}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--brand-primary)] px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#00B8E6] sm:w-auto"
                          >
                            Book now
                            <ArrowRight className="h-4 w-4" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
