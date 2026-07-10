"use client";
/* eslint-disable @next/next/no-img-element */

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { Building2, MapPin, Search, Sparkles, Star } from "lucide-react";
import type { VenueSummary } from "@/lib/sportynix-venues";
import { toAbsoluteSportynixUrl } from "@/lib/sportynix-venues";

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
  venues,
}: {
  venues: VenueSummary[];
}) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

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
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(34,168,86,0.16),transparent_26%),linear-gradient(180deg,#07101d_0%,#0b1220_48%,#08101b_100%)] pt-24 text-white">
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="rounded-[2.2rem] border border-white/10 bg-white/5 p-6 shadow-2xl shadow-black/25 backdrop-blur lg:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/10 px-4 py-1.5 text-sm font-semibold text-[var(--brand-primary)]">
                <Building2 className="h-4 w-4" />
                Complex Discovery
              </span>
              <h1 className="mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl">
                Explore Sportynix indoor complexes.
              </h1>
              <p className="mt-4 text-base leading-7 text-slate-300 sm:text-lg">
                Browse read-only venue profiles with location, category, ratings, and full sport listings.
                This page is for discovery only and does not include booking actions.
              </p>
            </div>

            <Link
              href="/auth/sign-in"
              className="inline-flex items-center justify-center rounded-full border border-white/10 bg-black/20 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Sign in for app features
            </Link>
          </div>

          <div className="mt-8 flex items-center gap-3 rounded-[1.5rem] border border-white/10 bg-[#0A0F1C]/80 px-4 py-3">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by complex name, city, district, sport, or address"
              className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-400">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/20 px-3 py-1.5">
              <Sparkles className="h-4 w-4 text-[var(--brand-primary)]" />
              {filteredVenues.length} indoor complexes
            </span>
          </div>

          {filteredVenues.length === 0 ? (
            <div className="mt-10 rounded-[1.8rem] border border-white/10 bg-[#0A0F1C]/75 px-6 py-14 text-center">
              <p className="text-xl font-semibold text-white">No indoor complexes matched this search.</p>
              <p className="mt-3 text-sm text-slate-400">Try a different venue name, location, or sport.</p>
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
                      <div className="relative min-h-[280px] bg-[radial-gradient(circle_at_top,rgba(34,168,86,0.18),transparent_58%),#111827]">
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

                      <div className="p-6 lg:p-8">
                        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                          <div className="max-w-3xl">
                            <h2 className="text-3xl font-semibold tracking-tight text-white">
                              {venue.name}
                            </h2>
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
