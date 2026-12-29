/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Globe, Mail, MapPin, Phone, Star } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getVenueDetail, toAbsoluteSportynixUrl } from "@/lib/sportynix-venues";

export const metadata: Metadata = {
  title: "Venue Details",
  description: "Explore the full Sportynix venue profile, sports lineup, and gallery.",
};

function formatSportPrice(price?: number | string | null) {
  const numericPrice = typeof price === "string" ? Number(price) : price;
  if (typeof numericPrice !== "number" || Number.isNaN(numericPrice)) {
    return "Price on request";
  }

  return `LKR ${numericPrice.toLocaleString("en-LK")}`;
}

async function loadVenue(venueId: string) {
  try {
    return await getVenueDetail(venueId);
  } catch {
    return null;
  }
}

export default async function VenueDetailsPage({
  params,
}: {
  params: Promise<{ venueId: string }>;
}) {
  const { venueId } = await params;
  const venue = await loadVenue(venueId);

  if (!venue) {
    notFound();
  }

  const heroImage =
    toAbsoluteSportynixUrl(venue.cover_image) ||
    toAbsoluteSportynixUrl(venue.image_url) ||
    toAbsoluteSportynixUrl(venue.gallery_images?.[0]?.image_url) ||
    null;
  const galleryImages = [
    ...(heroImage ? [heroImage] : []),
    ...(venue.gallery_images?.map((item) => toAbsoluteSportynixUrl(item.image_url)).filter(Boolean) as string[]),
  ].filter((value, index, items) => items.indexOf(value) === index);

  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-24 theme-text-primary" style={{ background: "radial-gradient(circle at top, color-mix(in srgb, var(--brand-primary) 16%, transparent) 0%, transparent 26%), linear-gradient(180deg, var(--surface-1) 0%, var(--surface-2) 48%, var(--surface-1) 100%)" }}>
        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
          <div className="theme-border rounded-[2rem] border p-5 shadow-2xl backdrop-blur sm:p-6 lg:p-8" style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 88%, transparent)" }}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <Link
                href="/complexes"
                className="theme-border theme-text-primary inline-flex items-center gap-2 rounded-full border bg-black/20 px-4 py-2 text-sm font-semibold transition-colors hover:bg-white/10"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to complexes
              </Link>
              <Link
                href={`/complexes/${venue.id}/book`}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--brand-primary)] px-5 py-3 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#00B8E6]"
              >
                Book this venue
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
              <div className="theme-border overflow-hidden rounded-[1.8rem] border theme-surface-2">
                {heroImage ? (
                  <img src={heroImage} alt={venue.name} className="h-full min-h-[280px] w-full object-cover sm:min-h-[420px]" />
                ) : (
                  <div className="theme-text-muted flex min-h-[280px] items-center justify-center text-sm sm:min-h-[420px]">
                    No venue image
                  </div>
                )}
              </div>

              <div className="theme-border rounded-[1.8rem] border p-5 sm:p-6" style={{ backgroundColor: "color-mix(in srgb, var(--surface-2) 85%, transparent)" }}>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-full bg-[var(--brand-primary)]/12 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--brand-primary)]">
                    {venue.venue_category || "Venue"}
                  </span>
                  {venue.is_featured ? (
                    <span className="theme-text-primary rounded-full bg-white/8 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em]">
                      Featured
                    </span>
                  ) : null}
                </div>

                <h1 className="theme-text-primary mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                  {venue.name}
                </h1>
                <p className="theme-text-secondary mt-3 flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-[var(--brand-primary)]" />
                  {[venue.address, venue.city_name || venue.city, venue.district_name || venue.district].filter(Boolean).join(", ")}
                </p>

                {venue.description ? (
                  <p className="theme-text-secondary mt-5 text-sm leading-7 sm:text-base">
                    {venue.description}
                  </p>
                ) : null}

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-[1.3rem] border border-white/10 bg-white/5 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Rating</p>
                    <p className="mt-3 inline-flex items-center gap-2 text-xl font-semibold text-white">
                      <Star className="h-5 w-5 fill-[#FACC15] text-[#FACC15]" />
                      {venue.rating || "New"}
                    </p>
                  </div>
                  <div className="rounded-[1.3rem] border border-white/10 bg-white/5 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Reviews</p>
                    <p className="mt-3 text-xl font-semibold text-white">{venue.reviews ?? 0}</p>
                  </div>
                </div>

                <div className="mt-6 space-y-3 text-sm text-slate-300">
                  {venue.contact_number ? (
                    <div className="flex items-center gap-3">
                      <Phone className="h-4 w-4 text-[var(--brand-primary)]" />
                      <span>{venue.contact_number}</span>
                    </div>
                  ) : null}
                  {venue.email_address ? (
                    <div className="flex items-center gap-3">
                      <Mail className="h-4 w-4 text-[var(--brand-primary)]" />
                      <span>{venue.email_address}</span>
                    </div>
                  ) : null}
                  {venue.website ? (
                    <div className="flex items-center gap-3">
                      <Globe className="h-4 w-4 text-[var(--brand-primary)]" />
                      <a href={venue.website} target="_blank" rel="noreferrer" className="underline decoration-white/20 underline-offset-4">
                        {venue.website}
                      </a>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {galleryImages.length > 1 ? (
              <div className="mt-8">
                <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-500">Gallery</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {galleryImages.map((imageUrl, index) => (
                    <div key={`${imageUrl}-${index}`} className="overflow-hidden rounded-[1.4rem] border border-white/10 bg-[#0A0F1C]">
                      <img src={imageUrl} alt={`${venue.name} gallery ${index + 1}`} className="h-56 w-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-8">
              <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-500">Sports available</h2>
              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                {(venue.sports ?? []).length > 0 ? (
                  venue.sports!.map((sport) => (
                    <div key={sport.id} className="rounded-[1.5rem] border border-white/10 bg-[#0A0F1C]/85 p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="text-xl font-semibold text-white">{sport.name}</h3>
                          <p className="mt-2 text-sm text-slate-400">{formatSportPrice(sport.price)}</p>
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

                      {(sport.facilities ?? []).length > 0 ? (
                        <div className="mt-5">
                          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Facilities</p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {(sport.facilities ?? []).map((facility) => (
                              <span key={`${sport.id}-${facility.name}`} className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200">
                                {facility.name}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ))
                ) : (
                  <div className="rounded-[1.4rem] border border-dashed border-white/10 bg-white/4 px-4 py-5 text-sm text-slate-400">
                    Sport information has not been published for this venue yet.
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
