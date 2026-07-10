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
    <section id="live-events" className="relative overflow-hidden bg-[#08101d] py-24 lg:py-28">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(49,94,251,0.18),_transparent_32%),radial-gradient(circle_at_bottom_left,_rgba(34,168,86,0.14),_transparent_28%)]" />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex rounded-full border border-[#315efb]/30 bg-[#315efb]/10 px-4 py-1.5 text-sm font-semibold text-[#76a0ff]">
              Live Events
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              One public place for auctions now, match broadcasts next.
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-400">
              This website section stays focused on public live event visibility. Active auction boards appear below today, and the same section is ready for future live match broadcasts.
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-[30px] border border-white/10 bg-white/5 p-6 backdrop-blur">
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#76a0ff]">
              Auction Rooms
            </p>
            <h3 className="mt-4 text-2xl font-bold text-white">
              Public auction boards update here in real time
            </h3>
            <p className="mt-3 text-sm leading-7 text-slate-400">
              Open any live auction to follow the current player, latest bid leader, purse movement, and host commentary.
            </p>
          </div>

          <div className="rounded-[30px] border border-white/10 bg-[linear-gradient(180deg,rgba(49,94,251,0.14),rgba(255,255,255,0.04))] p-6 backdrop-blur">
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#8eb0ff]">
              Broadcasts Next
            </p>
            <h3 className="mt-4 text-2xl font-bold text-white">
              Live match streams can slot into this same event hub
            </h3>
            <p className="mt-3 text-sm leading-7 text-slate-300">
              Keep this as the collective public events layer so auctions and future match broadcasts share one clear destination on the website.
            </p>
          </div>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {auctions.length === 0 ? (
            <div className="lg:col-span-3 rounded-[30px] border border-white/10 bg-white/5 p-10 text-center backdrop-blur">
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#76a0ff]">
                No Active Public Auction Rooms
              </p>
              <h3 className="mt-4 text-2xl font-bold text-white">
                A live event card will appear here automatically
              </h3>
              <p className="mt-3 text-sm leading-7 text-slate-400">
                Once a public league auction goes live, viewers will be able to open it from this event hub without typing any URL manually.
              </p>
            </div>
          ) : (
            auctions.map((auction) => (
              <Link
                key={auction.id}
                href={`/leagues/${auction.league_id}/auction`}
                className="group rounded-[30px] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.10),rgba(255,255,255,0.04))] p-6 backdrop-blur transition-transform duration-300 hover:-translate-y-1 hover:border-[#315efb]/45"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#315efb]/12 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.24em] text-[#8eb0ff]">
                    {auction.status}
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                    Auction Event
                  </span>
                </div>

                <h3 className="mt-5 text-2xl font-bold text-white transition-colors group-hover:text-[#8eb0ff]">
                  {auction.league_name}
                </h3>

                <div className="mt-6 rounded-[24px] border border-white/8 bg-black/20 p-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-slate-500">
                    Current Player
                  </p>
                  <p className="mt-3 text-xl font-bold text-white">
                    {auction.current_player_name || "Awaiting nomination"}
                  </p>
                  <div className="mt-5 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-500">
                        Highest Bid
                      </p>
                      <p className="mt-2 text-4xl font-black text-[#76a0ff]">
                        {auction.current_bid.toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-500">
                        Bid Leader
                      </p>
                      <p className="mt-2 text-base font-bold text-white">
                        {auction.current_team_name || "No bids yet"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between">
                  <p className="text-sm text-slate-400">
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
