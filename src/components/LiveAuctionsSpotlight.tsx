"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type PublicAuction = {
  id: string;
  league_id: string;
  league_name: string;
  status: "live" | "paused";
  current_bid: number;
  current_team_name?: string | null;
  current_player_name?: string | null;
  updated_at: string;
};

const apiBase =
  process.env.NEXT_PUBLIC_SPORTYNIX_API_URL?.replace(/\/$/, "") ??
  (process.env.NODE_ENV === "development"
    ? "http://127.0.0.1:8000"
    : "https://api.sportynix.com");

const wsFromApi = (value: string) => {
  if (value.startsWith("https://")) return value.replace("https://", "wss://");
  if (value.startsWith("http://")) return value.replace("http://", "ws://");
  return value;
};

export default function LiveAuctionsSpotlight() {
  const [auctions, setAuctions] = useState<PublicAuction[]>([]);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const intentionalCloseRef = useRef(false);

  useEffect(() => {
    let ignore = false;

    const loadInitial = async () => {
      try {
        const response = await fetch(`${apiBase}/api/auction/sessions/public/`, {
          cache: "no-store",
        });
        if (!response.ok) return;
        const data = (await response.json()) as PublicAuction[];
        if (!ignore) {
          setAuctions(data);
        }
      } catch {}
    };

    loadInitial();

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    intentionalCloseRef.current = false;
    let socket: WebSocket | null = null;

    const clearReconnect = () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };

    const connect = () => {
      socket = new WebSocket(`${wsFromApi(apiBase)}/ws/auction/public/`);

      socket.onopen = () => {
        reconnectAttemptsRef.current = 0;
      };

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as {
            auctions?: PublicAuction[];
          };
          if (Array.isArray(payload.auctions)) {
            setAuctions(payload.auctions);
          }
        } catch {}
      };

      socket.onclose = () => {
        socket = null;
        if (intentionalCloseRef.current) return;
        reconnectAttemptsRef.current += 1;
        const delay = Math.min(1000 * 2 ** reconnectAttemptsRef.current, 15000);
        clearReconnect();
        reconnectTimeoutRef.current = setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      intentionalCloseRef.current = true;
      clearReconnect();
      if (socket) socket.close();
    };
  }, []);

  return (
    <section id="live-events" className="relative overflow-hidden py-24 lg:py-28 theme-surface-1">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(49,94,251,0.18),_transparent_32%),radial-gradient(circle_at_bottom_left,_rgba(34,168,86,0.14),_transparent_28%)]" />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex rounded-full border border-[#315efb]/30 bg-[#315efb]/10 px-4 py-1.5 text-sm font-semibold text-[#76a0ff]">
              Live Events
            </span>
            <h2 className="theme-text-primary mt-5 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              One public place for auctions now, match broadcasts next.
            </h2>
            <p className="theme-text-secondary mt-4 max-w-2xl text-base leading-7">
              This website section stays focused on public live event visibility. Active auction boards appear below today, and the same section is ready for future live match broadcasts.
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-[30px] border p-6 backdrop-blur theme-border" style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 72%, transparent)" }}>
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#76a0ff]">
              Auction Rooms
            </p>
            <h3 className="theme-text-primary mt-4 text-2xl font-bold">
              Public auction boards update here in real time
            </h3>
            <p className="theme-text-secondary mt-3 text-sm leading-7">
              Open any live auction to follow the current player, latest bid leader, purse movement, and host commentary.
            </p>
          </div>

          <div className="rounded-[30px] border p-6 backdrop-blur theme-border" style={{ background: "linear-gradient(180deg, rgba(49,94,251,0.14), color-mix(in srgb, var(--surface-0) 72%, transparent))" }}>
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#8eb0ff]">
              Broadcasts Next
            </p>
            <h3 className="theme-text-primary mt-4 text-2xl font-bold">
              Live match streams can slot into this same event hub
            </h3>
            <p className="theme-text-secondary mt-3 text-sm leading-7">
              Keep this as the collective public events layer so auctions and future match broadcasts share one clear destination on the website.
            </p>
          </div>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {auctions.length === 0 ? (
            <div className="lg:col-span-3 rounded-[30px] border p-10 text-center backdrop-blur theme-border" style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 72%, transparent)" }}>
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#76a0ff]">
                No Active Public Auction Rooms
              </p>
              <h3 className="theme-text-primary mt-4 text-2xl font-bold">
                A live event card will appear here automatically
              </h3>
              <p className="theme-text-secondary mt-3 text-sm leading-7">
                Once a public league auction goes live, viewers will be able to open it from this event hub without typing any URL manually.
              </p>
            </div>
          ) : (
            auctions.map((auction) => (
              <Link
                key={auction.id}
                href={`/leagues/${auction.league_id}/auction`}
                className="group rounded-[30px] border p-6 backdrop-blur transition-transform duration-300 hover:-translate-y-1 hover:border-[#315efb]/45 theme-border"
                style={{ background: "linear-gradient(180deg, color-mix(in srgb, var(--surface-3) 88%, transparent), color-mix(in srgb, var(--surface-0) 72%, transparent))" }}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#315efb]/12 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.24em] text-[#8eb0ff]">
                    {auction.status}
                  </span>
                  <span className="theme-text-muted text-xs font-semibold uppercase tracking-[0.22em]">
                    Auction Event
                  </span>
                </div>

                <h3 className="theme-text-primary mt-5 text-2xl font-bold transition-colors group-hover:text-[#8eb0ff]">
                  {auction.league_name}
                </h3>

                <div className="mt-6 rounded-[24px] border p-5 theme-border" style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 68%, transparent)" }}>
                  <p className="theme-text-muted text-[11px] font-bold uppercase tracking-[0.28em]">
                    Current Player
                  </p>
                  <p className="theme-text-primary mt-3 text-xl font-bold">
                    {auction.current_player_name || "Awaiting nomination"}
                  </p>
                  <div className="mt-5 flex items-end justify-between gap-3">
                    <div>
                      <p className="theme-text-muted text-[11px] font-bold uppercase tracking-[0.24em]">
                        Highest Bid
                      </p>
                      <p className="mt-2 text-4xl font-black text-[#76a0ff]">
                        {auction.current_bid.toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="theme-text-muted text-[11px] font-bold uppercase tracking-[0.24em]">
                        Bid Leader
                      </p>
                      <p className="theme-text-primary mt-2 text-base font-bold">
                        {auction.current_team_name || "No bids yet"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between">
                  <p className="theme-text-secondary text-sm">
                    Updated {new Date(auction.updated_at).toLocaleTimeString()}
                  </p>
                  <span className="text-sm font-semibold text-[#76a0ff]">
                    Open Event {"->"}
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
