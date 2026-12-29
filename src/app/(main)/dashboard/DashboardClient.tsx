"use client";

import React from "react";
import Link from "next/link";
import { CalendarDays, IdCard, MapPin } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { api, rows } from "@/lib/client";
import { mapMatch } from "@/lib/scoring";
import { mapBookingHistoryItem } from "@/lib/sportynix-bookings";
import { discoverVenues, toAbsoluteSportynixUrl, type VenueSummary } from "@/lib/sportynix-venues";
import { Loading, Logo, MatchCard, useLoad } from "@/components/app/ui";

const venuePhoto = (v: VenueSummary) =>
  toAbsoluteSportynixUrl(v.image_url || v.gallery_images?.[0]?.image_url || v.sports?.find((s) => s.image)?.image || null);

/** One part of the page failing must not hide the others. */
const orNull = <T,>(work: Promise<T>) => work.catch(() => null);

export default function DashboardClient() {
  const { user } = useAuth();
  const { data } = useLoad(async () => {
    const [identity, live, bookings, venues] = await Promise.all([
      orNull(api("auth/player-identity/")),
      orNull(api("cricket-scoring/v2/matches/?status=live")),
      orNull(api("my-bookings/?booking_type=normal&status=upcoming&page_size=3")),
      orNull(discoverVenues({ featured: true, limit: 4, perPage: 4 })),
    ]);
    return {
      needsId: !!identity && (!identity.identity?.value || !identity.phone_verified),
      live: rows(live).slice(0, 3).map((m) => ({ game: mapMatch(m), date: m.scheduled_date_snapshot || m.created_at })),
      bookings: rows(bookings).slice(0, 3).map(mapBookingHistoryItem),
      venues: venues?.results?.slice(0, 4) ?? [],
    };
  }, "home", 30000);

  return (
    <div className="wa">
      <div className="wa-head"><h1>Hi, {user?.first_name || user?.username}</h1></div>

      {data?.needsId && (
        <Link href="/player-id" className="wa-card wa-row">
          <IdCard size={22} aria-hidden="true" /><span className="wa-name grow">Finish your Board ID</span><span aria-hidden="true">›</span>
        </Link>
      )}

      <div className="wa-tiles">
        <Link href="/complexes"><MapPin size={24} aria-hidden="true" />Book a court</Link>
        <Link href="/bookings"><CalendarDays size={24} aria-hidden="true" />My bookings</Link>
      </div>

      {!data && <Loading />}

      {!!data?.live.length && (
        <>
          <h2>Live now</h2>
          {data.live.map(({ game, date }) => <MatchCard key={game.id} game={game} date={date} />)}
        </>
      )}

      {!!data?.bookings.length && (
        <>
          <h2>Upcoming bookings</h2>
          {data.bookings.map((b) => (
            <Link key={b.id} href="/bookings" className="wa-card">
              <div className="wa-name">{b.venue}</div>
              <p className="muted">{[b.sport, b.date, b.time].filter(Boolean).join(" · ")}</p>
            </Link>
          ))}
        </>
      )}

      {!!data?.venues.length && (
        <>
          <h2>Courts</h2>
          {data.venues.map((v) => (
            <Link key={v.id} href={`/complexes/${v.id}`} className="wa-card wa-row">
              <Logo src={venuePhoto(v)} name={v.name} />
              <div className="grow"><div className="wa-name">{v.name}</div><p className="muted">{v.city_name || v.city || v.address}</p></div>
            </Link>
          ))}
        </>
      )}
    </div>
  );
}
