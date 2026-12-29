"use client";
/* eslint-disable @next/next/no-img-element */

import { startTransition, useDeferredValue, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Building2, Loader2, MapPin, Navigation, Search, Sparkles, Star } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useVenueGeolocation } from "@/components/venues/useVenueGeolocation";
import { discoverVenues, toAbsoluteSportynixUrl, type VenueSummary } from "@/lib/sportynix-venues";

function getVenueImage(venue: VenueSummary) {
  return (
    toAbsoluteSportynixUrl(venue.image_url) ||
    toAbsoluteSportynixUrl(venue.gallery_images?.[0]?.image_url) ||
    toAbsoluteSportynixUrl(venue.sports?.find((sport) => sport.image)?.image) ||
    null
  );
}

function getVenueLocation(venue: VenueSummary) {
  const parts = [venue.city_name || venue.city, venue.district_name || venue.district].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : venue.address || "Sri Lanka";
}

function formatSportPrice(price?: number | string | null) {
  const numericPrice = typeof price === "string" ? Number(price) : price;
  if (typeof numericPrice !== "number" || Number.isNaN(numericPrice)) {
    return "Price on request";
  }

  return `LKR ${numericPrice.toLocaleString("en-LK")}`;
}

export default function ComplexesShowcaseClient({
  venues: initialVenues,
}: {
  venues: VenueSummary[];
}) {
  const { accessToken } = useAuth();
  const [query, setQuery] = useState("");
  const [venues, setVenues] = useState(initialVenues);
  const [isLoading, setIsLoading] = useState(false);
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
          featured: status !== "granted",
          lat: coordinates?.lat ?? null,
          lng: coordinates?.lng ?? null,
          limit: 24,
          page: 1,
          perPage: 24,
          radiusKm: 30,
          search: deferredQuery,
          venueCategory: "indoor",
        });

        if (!isMounted) {
          return;
        }

        startTransition(() => {
          setVenues(response.results ?? []);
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
  }, [accessToken, coordinates?.lat, coordinates?.lng, deferredQuery, status]);

  const filteredVenues = useMemo(() => {
    const normalized = deferredQuery.trim().toLowerCase();
    if (!normalized) {
      return venues;
    }

    return venues.filter((venue) => {
      const haystack = [
        venue.name,
        venue.address,
        venue.city_name,
        venue.city,
        venue.district_name,
        venue.district,
        venue.venue_category,
        ...(venue.sports?.map((sport) => sport.name) ?? []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalized);
    });
  }, [deferredQuery, venues]);

  return (
    <main className="min-h-screen pt-24 theme-text-primary" style={{ background: "radial-gradient(circle at top, color-mix(in srgb, var(--brand-primary) 16%, transparent) 0%, transparent 26%), linear-gradient(180deg, var(--surface-1) 0%, var(--surface-2) 48%, var(--surface-1) 100%)" }}>
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="theme-border rounded-[2.2rem] border p-6 shadow-2xl backdrop-blur lg:p-10" style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 88%, transparent)" }}>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/10 px-4 py-1.5 text-sm font-semibold text-[var(--brand-primary)]">
                <Building2 className="h-4 w-4" />
                Complex Discovery
              </span>
              <h1 className="theme-text-primary mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
                Explore Sportynix indoor complexes.
              </h1>
              <p className="theme-text-secondary mt-4 text-base leading-7 sm:text-lg">
                Browse nearby venue profiles with location, category, ratings, and full sport listings. On mobile,
                guests can still tap into booking and will be redirected to sign in first.
              </p>
            </div>

            <Link
              href="/auth/sign-in"
              className="theme-border theme-text-primary inline-flex items-center justify-center rounded-full border bg-black/20 px-5 py-3 text-sm font-semibold transition-colors hover:bg-white/10"
            >
              Sign in for app features
            </Link>
          </div>

          <div className="theme-border mt-8 flex items-center gap-3 rounded-[1.5rem] border px-4 py-3" style={{ backgroundColor: "color-mix(in srgb, var(--surface-2) 80%, transparent)" }}>
            <Search className="theme-text-muted h-4 w-4" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by complex name, city, district, sport, or address"
              className="theme-text-primary w-full bg-transparent text-sm outline-none placeholder:text-slate-500"
            />
          </div>

          <div className="theme-text-secondary mt-4 flex flex-wrap items-center gap-3 text-sm">
            <span className="theme-border inline-flex items-center gap-2 rounded-full border bg-black/20 px-3 py-1.5">
              <Sparkles className="h-4 w-4 text-[var(--brand-primary)]" />
              {filteredVenues.length} indoor complexes
            </span>
            <span className="theme-border inline-flex items-center gap-2 rounded-full border bg-black/20 px-3 py-1.5">
              <Navigation className="h-4 w-4 text-[var(--brand-primary)]" />
              {status === "granted"
                ? "Nearby venues"
                : status === "requesting"
                  ? "Checking location"
                  : "Featured venues fallback"}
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
            <div className="mt-4 rounded-[1.2rem] border border-amber-400/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
              {locationError}
            </div>
          ) : null}

          {errorMessage ? (
            <div className="mt-4 rounded-[1.2rem] border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
              {errorMessage}
            </div>
          ) : null}

          {isLoading ? (
            <div className="theme-border mt-10 flex min-h-52 items-center justify-center rounded-[1.8rem] border" style={{ backgroundColor: "color-mix(in srgb, var(--surface-2) 75%, transparent)" }}>
              <Loader2 className="h-6 w-6 animate-spin text-[var(--brand-primary)]" />
            </div>
          ) : filteredVenues.length === 0 ? (
            <div className="theme-border mt-10 rounded-[1.8rem] border px-6 py-14 text-center" style={{ backgroundColor: "color-mix(in srgb, var(--surface-2) 75%, transparent)" }}>
              <p className="theme-text-primary text-xl font-semibold">No indoor complexes matched this search.</p>
              <p className="theme-text-secondary mt-3 text-sm">Try a different venue name, location, or sport.</p>
            </div>
          ) : (
            <div className="mt-10 space-y-6">
              {filteredVenues.map((venue) => {
                const venueImage = getVenueImage(venue);

                return (
                  <article
                    key={venue.id}
                    className="overflow-hidden rounded-[2rem] border border-white/10 bg-[#0A0F1C]/88 shadow-[0_28px_70px_rgba(0,0,0,0.24)]"
                  >
                    <div className="grid gap-0 lg:grid-cols-[360px_minmax(0,1fr)]">
                      <div className="relative min-h-[240px] bg-[radial-gradient(circle_at_top,rgba(34,168,86,0.18),transparent_58%),#111827] sm:min-h-[280px]">
                        {venueImage ? (
                          <img
                            src={venueImage}
                            alt={venue.name}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-full min-h-[280px] items-center justify-center text-sm font-semibold text-slate-400">
                            No venue image
                          </div>
                        )}

                        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-5">
                          <span className="rounded-full bg-black/65 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-white">
                            {venue.venue_category || "Indoor"}
                          </span>
                          {venue.is_featured ? (
                            <span className="rounded-full bg-[var(--brand-primary)] px-3 py-1 text-xs font-semibold text-[#0F172A]">
                              Featured
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="p-5 sm:p-6 lg:p-8">
                        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                          <div className="max-w-3xl">
                            <Link
                              href={`/complexes/${venue.id}`}
                              className="text-2xl font-semibold tracking-tight text-white transition-colors hover:text-[var(--brand-primary)] sm:text-3xl"
                            >
                              {venue.name}
                            </Link>
                            <p className="mt-3 flex items-center gap-2 text-sm text-slate-400">
                              <MapPin className="h-4 w-4 text-[var(--brand-primary)]" />
                              {getVenueLocation(venue)}
                            </p>
                            {venue.address ? (
                              <p className="mt-2 text-sm leading-6 text-slate-300">{venue.address}</p>
                            ) : null}
                          </div>

                          <div className="flex flex-wrap gap-3">
                            {venue.rating ? (
                              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200">
                                <Star className="h-4 w-4 fill-[#FACC15] text-[#FACC15]" />
                                {venue.rating}
                              </div>
                            ) : null}
                            <div className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300">
                              {venue.reviews ?? 0} reviews
                            </div>
                          </div>
                        </div>

                        <div className="mt-6 grid gap-4 sm:grid-cols-3">
                          <div className="rounded-[1.4rem] border border-white/10 bg-white/5 p-4">
                            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                              Category
                            </p>
                            <p className="mt-3 text-lg font-semibold text-white">
                              {venue.venue_category || "Indoor"}
                            </p>
                          </div>
                          <div className="rounded-[1.4rem] border border-white/10 bg-white/5 p-4">
                            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                              Sports
                            </p>
                            <p className="mt-3 text-lg font-semibold text-white">
                              {venue.sports?.length ?? 0}
                            </p>
                          </div>
                          <div className="rounded-[1.4rem] border border-white/10 bg-white/5 p-4">
                            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                              Gallery
                            </p>
                            <p className="mt-3 text-lg font-semibold text-white">
                              {venue.gallery_images?.length ?? 0} images
                            </p>
                          </div>
                        </div>

                        <div className="mt-7">
                          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                            Sports available
                          </p>
                          <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            {(venue.sports ?? []).length > 0 ? (
                              venue.sports!.map((sport) => (
                                <div
                                  key={`${venue.id}-${sport.id}`}
                                  className="rounded-[1.4rem] border border-white/10 bg-[#07111d] p-4"
                                >
                                  <div className="flex items-start justify-between gap-4">
                                    <div>
                                      <h3 className="text-base font-semibold text-white">{sport.name}</h3>
                                      <p className="mt-2 text-sm text-slate-400">
                                        {formatSportPrice(sport.price)}
                                      </p>
                                    </div>
                                    <span
                                      className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${
                                        sport.available === false
                                          ? "bg-rose-500/12 text-rose-200"
                                          : "bg-emerald-500/12 text-emerald-200"
                                      }`}
                                    >
                                      {sport.available === false ? "Unavailable" : "Available"}
                                    </span>
                                  </div>
                                </div>
                              ))
                            ) : (
                              <div className="rounded-[1.4rem] border border-dashed border-white/10 bg-white/4 px-4 py-5 text-sm text-slate-400">
                                Sport information has not been published for this complex yet.
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="mt-7 flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-sm text-slate-400">
                            {venue.distance_display || `${venue.reviews ?? 0} reviews`}
                          </p>
                          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                            <Link
                              href={`/complexes/${venue.id}`}
                              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 sm:w-auto"
                            >
                              View details
                            </Link>
                            {accessToken ? (
                              <Link
                                href={`/complexes/${venue.id}/book`}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--brand-primary)] px-5 py-3 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#00B8E6] sm:w-auto"
                              >
                                Book now
                                <ArrowRight className="h-4 w-4" />
                              </Link>
                            ) : (
                              <Link
                                href={`/auth/sign-in?next=${encodeURIComponent(`/complexes/${venue.id}/book`)}`}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--brand-primary)] px-5 py-3 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#00B8E6] sm:w-auto"
                              >
                                Book now
                                <ArrowRight className="h-4 w-4" />
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
