"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, Clock3, Loader2, Signal, Wifi, WifiOff, X } from "lucide-react";
import { getSportynixApiBaseUrl } from "@/lib/sportynix-auth";
import {
  createBrowserBooking,
  holdVenueSlot,
  releaseVenueSlot,
  type SlotAvailabilityItem,
} from "@/lib/sportynix-bookings";
import type { VenueSummary } from "@/lib/sportynix-venues";

interface BrowserBookingPanelProps {
  accessToken: string | null;
  isOpen: boolean;
  onClose: () => void;
  venue: VenueSummary | null;
}

type ConnectionState = "idle" | "connecting" | "connected" | "error";

interface HeldSlotRef {
  date: string;
  endTime: string;
  sportId: number;
  startTime: string;
}

function getTodayString() {
  return new Date().toISOString().slice(0, 10);
}

function getMaxBookingDateString() {
  const next = new Date();
  next.setDate(next.getDate() + 30);
  return next.toISOString().slice(0, 10);
}

function wsFromApi(value: string) {
  if (value.startsWith("https://")) return value.replace("https://", "wss://");
  if (value.startsWith("http://")) return value.replace("http://", "ws://");
  return value;
}

function normalizePrice(value?: number | string | null) {
  const parsed = typeof value === "string" ? Number(value) : value;
  return typeof parsed === "number" && Number.isFinite(parsed) ? parsed : 0;
}

const currencyFormatter = new Intl.NumberFormat("en-LK", {
  maximumFractionDigits: 0,
});

export default function BrowserBookingPanel({
  accessToken,
  isOpen,
  onClose,
  venue,
}: BrowserBookingPanelProps) {
  const [selectedSportId, setSelectedSportId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState(getTodayString());
  const [slots, setSlots] = useState<SlotAvailabilityItem[]>([]);
  const [selectedSlotKey, setSelectedSlotKey] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>("idle");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isBooking, setIsBooking] = useState(false);
  const [isHolding, setIsHolding] = useState(false);

  const socketRef = useRef<WebSocket | null>(null);
  const pingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const heldSlotRef = useRef<HeldSlotRef | null>(null);
  const selectedDateRef = useRef(selectedDate);
  const venueIdRef = useRef<number | null>(venue?.id ?? null);
  const initializedVenueIdRef = useRef<number | null>(venue?.id ?? null);

  const sports = useMemo(() => venue?.sports ?? [], [venue]);
  const selectedSport = useMemo(
    () => sports.find((sport) => sport.id === selectedSportId) ?? sports[0] ?? null,
    [selectedSportId, sports],
  );
  const selectedSlot = useMemo(
    () => slots.find((slot) => slot.slot_key === selectedSlotKey) ?? null,
    [selectedSlotKey, slots],
  );

  const clearPing = useCallback(() => {
    if (pingRef.current) {
      clearInterval(pingRef.current);
      pingRef.current = null;
    }
  }, []);

  const requestAvailability = useCallback(() => {
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN || !venue || !selectedSport) {
      return;
    }

    socketRef.current.send(
      JSON.stringify({
        type: "get_availability",
        date: selectedDate,
        venue_id: venue.id,
        exclude_current_user_holds: true,
      }),
    );
  }, [selectedDate, selectedSport, venue]);

  useEffect(() => {
    selectedDateRef.current = selectedDate;
  }, [selectedDate]);

  useEffect(() => {
    venueIdRef.current = venue?.id ?? null;
  }, [venue]);

  const releaseHeldSlot = useCallback(async () => {
    const held = heldSlotRef.current;
    if (!held || !accessToken) {
      heldSlotRef.current = null;
      return;
    }

    heldSlotRef.current = null;

    try {
      await releaseVenueSlot(accessToken, held);
    } catch {
      // Keep cleanup silent. Server-side expiry or booking completion can already release the hold.
    }
  }, [accessToken]);

  useEffect(() => {
    const previousVenueId = initializedVenueIdRef.current;

    if (!venue) {
      setSelectedSportId(null);
      setSelectedSlotKey(null);
      setSlots([]);
      initializedVenueIdRef.current = null;
      venueIdRef.current = null;
      return;
    }

    const nextSports = venue.sports ?? [];
    const venueChanged = previousVenueId !== venue.id;

    setSelectedSportId((current) => {
      if (!venueChanged && current && nextSports.some((sport) => sport.id === current)) {
        return current;
      }
      return nextSports[0]?.id ?? null;
    });

    if (venueChanged) {
      setSelectedDate(getTodayString());
    }

    setSelectedSlotKey(null);
    setSlots([]);
    setFeedback(null);
    setErrorMessage(null);
    initializedVenueIdRef.current = venue.id;
    venueIdRef.current = venue.id;
  }, [venue]);

  useEffect(() => {
    if (!isOpen) {
      void releaseHeldSlot();
      setSelectedSlotKey(null);
      setFeedback(null);
      setErrorMessage(null);
      setConnectionState("idle");
    }
  }, [isOpen, releaseHeldSlot]);

  useEffect(() => {
    return () => {
      clearPing();
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      void releaseHeldSlot();
    };
  }, [clearPing, releaseHeldSlot]);

  useEffect(() => {
    if (!isOpen || !venue || !selectedSport || !accessToken) {
      clearPing();
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      return;
    }

    setConnectionState("connecting");
    setErrorMessage(null);

    const socket = new WebSocket(
      `${wsFromApi(getSportynixApiBaseUrl())}/ws/slots/${selectedSport.id}/?token=${encodeURIComponent(accessToken)}`,
    );

    socketRef.current = socket;

    socket.onopen = () => {
      setConnectionState("connected");
      clearPing();
      pingRef.current = setInterval(() => {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: "ping" }));
        }
      }, 30000);
    };

    socket.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as {
          date?: string;
          error?: string;
          slots?: SlotAvailabilityItem[];
          type?: string;
          venue_id?: number;
        };

        if (payload.type === "error") {
          setConnectionState("error");
          setErrorMessage(payload.error || "Live slot connection returned an error.");
          return;
        }

        if (!payload.slots) {
          return;
        }

        if (payload.date && payload.date !== selectedDateRef.current) {
          return;
        }

        if (typeof payload.venue_id === "number" && payload.venue_id !== venueIdRef.current) {
          return;
        }

        setSlots(payload.slots);
        setSelectedSlotKey((current) => {
          if (!current) return current;
          const nextSlot = payload.slots?.find((slot) => slot.slot_key === current);
          if (!nextSlot || !nextSlot.available) {
            heldSlotRef.current = null;
            return null;
          }
          return current;
        });
      } catch {
        setErrorMessage("Failed to read a live slot update.");
      }
    };

    socket.onerror = () => {
      setConnectionState("error");
      setErrorMessage("WebSocket connection failed for this sport.");
    };

    socket.onclose = () => {
      clearPing();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
      setConnectionState((current) => (current === "error" ? current : "idle"));
    };

    return () => {
      clearPing();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
      socket.close();
    };
  }, [accessToken, clearPing, isOpen, selectedSport, venue]);

  useEffect(() => {
    if (isOpen && connectionState === "connected") {
      requestAvailability();
    }
  }, [connectionState, isOpen, requestAvailability]);

  const handleSelectSlot = useCallback(
    async (slot: SlotAvailabilityItem) => {
      if (!accessToken || !selectedSport || !slot.available) {
        return;
      }

      setErrorMessage(null);
      setFeedback(null);
      setIsHolding(true);

      try {
        if (selectedSlotKey === slot.slot_key) {
          await releaseHeldSlot();
          setSelectedSlotKey(null);
          requestAvailability();
          return;
        }

        await releaseHeldSlot();
        await holdVenueSlot(accessToken, {
          sportId: selectedSport.id,
          date: selectedDate,
          startTime: slot.raw_start,
          endTime: slot.raw_end,
        });

        heldSlotRef.current = {
          sportId: selectedSport.id,
          date: selectedDate,
          startTime: slot.raw_start,
          endTime: slot.raw_end,
        };
        setSelectedSlotKey(slot.slot_key);
      } catch (error) {
        setSelectedSlotKey(null);
        setErrorMessage(error instanceof Error ? error.message : "Unable to hold this slot right now.");
        requestAvailability();
      } finally {
        setIsHolding(false);
      }
    },
    [accessToken, releaseHeldSlot, requestAvailability, selectedDate, selectedSlotKey, selectedSport],
  );

  const handleCreateBooking = useCallback(async () => {
    if (!accessToken || !selectedSport || !selectedSlot || !venue) {
      return;
    }

    setIsBooking(true);
    setFeedback(null);
    setErrorMessage(null);

    try {
      const response = await createBrowserBooking(accessToken, {
        complexId: venue.id,
        gameId: selectedSport.id,
        bookingDate: selectedDate,
        paymentMethod: "Card",
        slots: [
          {
            start_time: selectedSlot.raw_start,
            end_time: selectedSlot.raw_end,
            duration: selectedSlot.duration,
            price: normalizePrice(selectedSport.price),
          },
        ],
      });

      await releaseHeldSlot();
      setSelectedSlotKey(null);
      requestAvailability();

      const createdCount = Array.isArray(response.bookings) ? response.bookings.length : 1;
      setFeedback(`${createdCount} booking confirmed for ${venue.name}.`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Booking failed. Please try again.");
      requestAvailability();
    } finally {
      setIsBooking(false);
    }
  }, [accessToken, releaseHeldSlot, requestAvailability, selectedDate, selectedSlot, selectedSport, venue]);

  if (!isOpen || !venue) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-[#020617]/80 p-0 backdrop-blur-sm md:items-center md:p-4 lg:p-6">
      <div className="flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-[2rem] border border-white/10 bg-[#08101d] shadow-2xl shadow-black/40 md:h-auto md:max-h-[95vh] md:rounded-[2rem]">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-4 py-4 sm:px-5 lg:px-8 lg:py-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-primary)]">
              Browser Booking
            </p>
            <h2 className="mt-3 text-xl font-semibold text-white sm:text-2xl">{venue.name}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              Book directly from the website using the same live slot-availability WebSocket feed used by the app.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-200 transition-colors hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid flex-1 gap-0 overflow-y-auto lg:grid-cols-[0.92fr_1.08fr]">
          <aside className="border-b border-white/10 p-4 sm:p-5 lg:border-b-0 lg:border-r lg:p-8">
            <div className="rounded-[1.5rem] border border-white/10 bg-white/5 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Realtime status</p>
              <div className="mt-4 flex items-center gap-3">
                <span
                  className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                    connectionState === "connected"
                      ? "bg-emerald-500/15 text-emerald-300"
                      : connectionState === "connecting"
                        ? "bg-amber-500/15 text-amber-200"
                        : connectionState === "error"
                          ? "bg-rose-500/15 text-rose-200"
                          : "bg-slate-500/15 text-slate-300"
                  }`}
                >
                  {connectionState === "connected" ? (
                    <Wifi className="h-4 w-4" />
                  ) : connectionState === "connecting" ? (
                    <Signal className="h-4 w-4" />
                  ) : (
                    <WifiOff className="h-4 w-4" />
                  )}
                  {connectionState === "connected"
                    ? "Live slot feed connected"
                    : connectionState === "connecting"
                      ? "Connecting"
                      : connectionState === "error"
                        ? "Connection issue"
                        : "Idle"}
                </span>
              </div>

              <div className="mt-6">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Pick sport</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {sports.map((sport) => {
                    const isActive = selectedSport?.id === sport.id;
                    return (
                      <button
                        key={sport.id}
                        type="button"
                        onClick={() => setSelectedSportId(sport.id)}
                        className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                          isActive
                            ? "bg-[var(--brand-primary)] text-[#0F172A]"
                            : "border border-white/10 bg-black/20 text-slate-200 hover:bg-white/10"
                        }`}
                      >
                        {sport.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6">
                <label className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                  Booking date
                </label>
                <div className="mt-3 flex items-center gap-3 rounded-[1.2rem] border border-white/10 bg-black/20 px-4 py-3">
                  <CalendarDays className="h-4 w-4 text-[var(--brand-primary)]" />
                  <input
                    type="date"
                    value={selectedDate}
                    min={getTodayString()}
                    max={getMaxBookingDateString()}
                    onChange={(event) => {
                      setSelectedDate(event.target.value);
                      setSelectedSlotKey(null);
                      setFeedback(null);
                      setErrorMessage(null);
                    }}
                    className="w-full bg-transparent text-sm text-white outline-none [color-scheme:dark]"
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-[1.5rem] border border-white/10 bg-[#0A0F1C]/90 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Selection</p>
              {selectedSport ? (
                <div className="mt-4 space-y-3 text-sm text-slate-300">
                  <div className="flex items-center justify-between gap-3">
                    <span>Sport</span>
                    <span className="font-semibold text-white">{selectedSport.name}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span>Price</span>
                    <span className="font-semibold text-white">
                      LKR {currencyFormatter.format(normalizePrice(selectedSport.price))}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span>Date</span>
                    <span className="font-semibold text-white">{selectedDate}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span>Slot</span>
                    <span className="font-semibold text-white">
                      {selectedSlot ? `${selectedSlot.start} - ${selectedSlot.end}` : "Choose a live slot"}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-400">This venue does not have any visible sports yet.</p>
              )}

              {feedback ? (
                <div className="mt-5 rounded-2xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                  {feedback}
                </div>
              ) : null}

              {errorMessage ? (
                <div className="mt-5 rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                  {errorMessage}
                </div>
              ) : null}

              <div className="sticky bottom-0 mt-6 bg-[#0A0F1C]/90 pt-1">
                <button
                  type="button"
                  onClick={() => void handleCreateBooking()}
                  disabled={!selectedSlot || isBooking || isHolding}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--brand-primary)] px-6 py-3.5 font-semibold text-[#0F172A] transition-colors hover:bg-[#00B8E6] disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300"
                >
                  {isBooking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Clock3 className="h-4 w-4" />}
                  {isBooking ? "Confirming booking..." : "Book selected slot"}
                </button>
              </div>
            </div>
          </aside>

          <section className="p-4 sm:p-5 lg:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Live availability</p>
                <h3 className="mt-2 text-xl font-semibold text-white">
                  {selectedSport ? `${selectedSport.name} slots` : "Choose a sport"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => requestAvailability()}
                className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10 sm:self-auto"
              >
                Refresh
              </button>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
              {slots.length === 0 ? (
                <div className="col-span-full rounded-[1.5rem] border border-white/10 bg-[#0A0F1C]/70 px-6 py-12 text-center">
                  <p className="text-lg font-semibold text-white">
                    {connectionState === "connecting" ? "Connecting to live slots..." : "No slots loaded yet."}
                  </p>
                  <p className="mt-2 text-sm text-slate-400">
                    Pick a sport and date, then the WebSocket feed will load current browser-bookable slots.
                  </p>
                </div>
              ) : (
                slots.map((slot) => {
                  const isSelected = selectedSlotKey === slot.slot_key;

                  return (
                    <button
                      key={slot.slot_key}
                      type="button"
                      onClick={() => void handleSelectSlot(slot)}
                      disabled={!slot.available || isHolding || isBooking}
                      className={`rounded-[1.4rem] border px-4 py-4 text-left transition-colors ${
                        isSelected
                          ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/12"
                          : slot.available
                            ? "border-white/10 bg-[#0A0F1C]/80 hover:border-[var(--brand-primary)]/35"
                            : "border-white/10 bg-[#050A13] opacity-70"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-base font-semibold text-white">{slot.start}</span>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${
                            slot.available
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-slate-500/15 text-slate-400"
                          }`}
                        >
                          {slot.available ? "Available" : "Unavailable"}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-400">{slot.end}</p>
                      <p className="mt-4 text-sm text-slate-300">
                        {slot.disabled_reason || `${slot.available_courts ?? 0} of ${slot.total_courts ?? 0} courts open`}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
