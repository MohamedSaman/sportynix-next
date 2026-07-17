/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CircleX,
  CheckCircle2,
  Clock3,
  Loader2,
  MapPin,
  QrCode,
  Signal,
  Wifi,
  WifiOff,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { getSportynixApiBaseUrl } from "@/lib/sportynix-auth";
import {
  createBrowserBooking,
  getBookingQrCode,
  getMyBookings,
  getPermanentAvailability,
  getPermanentBookings,
  holdVenueSlot,
  mapBookingHistoryItem,
  releaseVenueSlot,
  type BookingApiRecord,
  type BookingHistoryItem,
  type SlotAvailabilityItem,
} from "@/lib/sportynix-bookings";
import { useLoadingOverlay } from "@/components/ui/LoadingOverlayProvider";
import {
  toAbsoluteSportynixUrl,
  type VenueDetail,
  type VenueSport,
} from "@/lib/sportynix-venues";

type BookingMode = "Normal" | "Permanent";
type ConnectionState = "idle" | "connecting" | "connected" | "error";

interface HeldSlotRef {
  date: string;
  endTime: string;
  sportId: number;
  startTime: string;
  isPermanent?: boolean;
  selectedDays?: number[];
}

interface PermanentSlotAvailability {
  available: boolean;
  days_remaining: number;
  booked_count: number;
  first_available_date: string | null;
  is_held: boolean;
  total_days_checked: number;
  max_courts: number;
  total_occupied_by_others: number;
}

type TimeSlot = SlotAvailabilityItem;
type ConfirmationBooking = BookingHistoryItem;

const dayOptions = [
  { id: 0, label: "Mon" },
  { id: 1, label: "Tue" },
  { id: 2, label: "Wed" },
  { id: 3, label: "Thu" },
  { id: 4, label: "Fri" },
  { id: 5, label: "Sat" },
  { id: 6, label: "Sun" },
] as const;

function getTodayString() {
  return new Date().toISOString().slice(0, 10);
}

function getMaxBookingDateString() {
  const next = new Date();
  next.setDate(next.getDate() + 30);
  return next.toISOString().slice(0, 10);
}

function getRecurringEndDateString(baseDate: string) {
  const next = new Date(baseDate);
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

function getVenueImage(venue: VenueDetail) {
  return (
    toAbsoluteSportynixUrl(venue.cover_image) ||
    toAbsoluteSportynixUrl(venue.image_url) ||
    toAbsoluteSportynixUrl(venue.gallery_images?.[0]?.image_url) ||
    toAbsoluteSportynixUrl(venue.sports?.find((sport) => sport.image)?.image) ||
    null
  );
}

function canonicalSlotKey(slot: Pick<TimeSlot, "slot_key" | "raw_start" | "raw_end">) {
  return slot.slot_key ?? `${slot.raw_start}-${slot.raw_end}`;
}

const currencyFormatter = new Intl.NumberFormat("en-LK", {
  maximumFractionDigits: 0,
});

function toConfirmationBookings(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return [] as ConfirmationBooking[];
  }

  const record = payload as { bookings?: BookingApiRecord[] } & BookingApiRecord;
  const source = Array.isArray(record.bookings) ? record.bookings : typeof record.id === "number" ? [record] : [];
  return source.map(mapBookingHistoryItem);
}

export default function VenueBookingExperience({
  accessToken,
  venue,
}: {
  accessToken: string;
  venue: VenueDetail;
}) {
  const [selectedSportId, setSelectedSportId] = useState<number | null>(venue.sports?.[0]?.id ?? null);
  const [selectedDate, setSelectedDate] = useState(getTodayString());
  const [bookingMode, setBookingMode] = useState<BookingMode>("Normal");
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [selectedSlots, setSelectedSlots] = useState<TimeSlot[]>([]);
  const [permanentAvailability, setPermanentAvailability] = useState<Record<string, PermanentSlotAvailability>>({});
  const [userExistingPermanentBookings, setUserExistingPermanentBookings] = useState<Set<string>>(new Set());
  const [connectionState, setConnectionState] = useState<ConnectionState>("idle");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedBookings, setConfirmedBookings] = useState<ConfirmationBooking[]>([]);
  const [isBooking, setIsBooking] = useState(false);
  const [isHolding, setIsHolding] = useState(false);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [isLoadingConfirmationQr, setIsLoadingConfirmationQr] = useState(false);
  const [isLoadingPermanent, setIsLoadingPermanent] = useState(false);
  const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);
  const [releasingSlots, setReleasingSlots] = useState<Set<string>>(new Set());
  const { hideLoading, showLoading } = useLoadingOverlay();

  const socketRef = useRef<WebSocket | null>(null);
  const pingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const connectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heldSlotsRef = useRef<Map<string, HeldSlotRef>>(new Map());
  const selectedDateRef = useRef(selectedDate);
  const venueIdRef = useRef(venue.id);
  const intentionalSocketCloseRef = useRef(false);

  const venueImage = useMemo(() => getVenueImage(venue), [venue]);
  const selectedSport = useMemo<VenueSport | null>(
    () => venue.sports?.find((sport) => sport.id === selectedSportId) ?? venue.sports?.[0] ?? null,
    [selectedSportId, venue.sports],
  );

  const clearPing = useCallback(() => {
    if (pingRef.current) {
      clearInterval(pingRef.current);
      pingRef.current = null;
    }
  }, []);

  const clearConnectTimer = useCallback(() => {
    if (connectTimerRef.current) {
      clearTimeout(connectTimerRef.current);
      connectTimerRef.current = null;
    }
  }, []);

  const clearSelectionState = useCallback(() => {
    setSelectedSlots([]);
    setPermanentAvailability({});
    setFeedback(null);
    setErrorMessage(null);
    setReleasingSlots(new Set());
  }, []);

  const releaseHeldSlot = useCallback(
    async (slot: HeldSlotRef) => {
      await releaseVenueSlot(accessToken, {
        sportId: slot.sportId,
        date: slot.date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        isPermanent: slot.isPermanent,
        selectedDays: slot.selectedDays,
      });
    },
    [accessToken],
  );

  const releaseAllHeldSlots = useCallback(async () => {
    const entries = Array.from(heldSlotsRef.current.entries());
    heldSlotsRef.current.clear();

    await Promise.all(
      entries.map(async ([, slot]) => {
        try {
          await releaseHeldSlot(slot);
        } catch {
          // Silent cleanup avoids trapping the user on navigation.
        }
      }),
    );
  }, [releaseHeldSlot]);

  const requestAvailability = useCallback(() => {
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN || !selectedSport) {
      return;
    }

    setIsLoadingSlots(true);
    socketRef.current.send(
      JSON.stringify({
        type: "get_availability",
        date: selectedDate,
        venue_id: venue.id,
        exclude_current_user_holds: true,
      }),
    );
  }, [selectedDate, selectedSport, venue.id]);

  const loadPermanentAvailability = useCallback(async () => {
    if (!selectedSport || selectedDays.length === 0) {
      setPermanentAvailability({});
      return;
    }

    setIsLoadingPermanent(true);
    try {
      const response = await getPermanentAvailability(accessToken, selectedSport.id, selectedDays);
      setPermanentAvailability(response.availability ?? {});
      if (Array.isArray(response.slots) && response.slots.length > 0) {
        setSlots(response.slots);
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to load permanent availability.");
    } finally {
      setIsLoadingPermanent(false);
    }
  }, [accessToken, selectedDays, selectedSport]);

  const loadUserExistingPermanentBookings = useCallback(async () => {
    if (!selectedSport || selectedDays.length === 0) {
      setUserExistingPermanentBookings(new Set());
      return;
    }

    try {
      const bookings = await getPermanentBookings(accessToken, selectedSport.id);
      const nextSet = new Set<string>();

      bookings.forEach((booking) => {
        const recurringConfig = booking.recurring_config as { selected_days?: number[] } | undefined;
        const bookingDays = recurringConfig?.selected_days ?? [];
        const hasOverlap = selectedDays.some((day) => bookingDays.includes(day));
        if (!hasOverlap) {
          return;
        }

        const start = booking.start_time;
        const end = booking.end_time;
        if (typeof start === "string" && typeof end === "string") {
          nextSet.add(`${start}-${end}`);
        }
      });

      setUserExistingPermanentBookings(nextSet);
    } catch {
      setUserExistingPermanentBookings(new Set());
    }
  }, [accessToken, selectedDays, selectedSport]);

  useEffect(() => {
    selectedDateRef.current = selectedDate;
    venueIdRef.current = venue.id;
  }, [selectedDate, venue.id]);

  useEffect(() => {
    return () => {
      clearConnectTimer();
      clearPing();
      intentionalSocketCloseRef.current = true;
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      void releaseAllHeldSlots();
    };
  }, [clearConnectTimer, clearPing, releaseAllHeldSlots]);

  useEffect(() => {
    void releaseAllHeldSlots();
    clearSelectionState();
    setConfirmedBookings([]);
    setIsConfirmationModalOpen(false);
    setSlots([]);
  }, [bookingMode, clearSelectionState, releaseAllHeldSlots, selectedDate, selectedSportId, selectedDays]);

  useEffect(() => {
    if (!selectedSport) {
      clearConnectTimer();
      clearPing();
      intentionalSocketCloseRef.current = true;
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      return;
    }

    setConnectionState("connecting");
    setErrorMessage(null);
    intentionalSocketCloseRef.current = false;
    clearConnectTimer();
    connectTimerRef.current = setTimeout(() => {
      if (intentionalSocketCloseRef.current) {
        return;
      }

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
            availability?: Record<string, PermanentSlotAvailability>;
            date?: string;
            error?: string;
            selected_days?: number[];
            slots?: TimeSlot[];
            type?: string;
            venue_id?: number;
          };

          if (payload.type === "error") {
            setConnectionState("error");
            setErrorMessage(payload.error || "Live slot connection returned an error.");
            return;
          }

          if (payload.type === "permanent_availability_refresh") {
            void loadPermanentAvailability();
            return;
          }

          if (payload.type === "permanent_availability_update" && payload.availability) {
            setPermanentAvailability(payload.availability);
            if (Array.isArray(payload.slots) && payload.slots.length > 0) {
              setSlots(payload.slots);
            }
            setIsLoadingPermanent(false);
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
          setIsLoadingSlots(false);
        } catch {
          setErrorMessage("Failed to read a live slot update.");
          setIsLoadingSlots(false);
        }
      };

      socket.onerror = () => {
        if (!intentionalSocketCloseRef.current) {
          setConnectionState("error");
          setErrorMessage("WebSocket connection failed for this sport.");
        }
      };

      socket.onclose = () => {
        clearPing();
        if (socketRef.current === socket) {
          socketRef.current = null;
        }
        if (!intentionalSocketCloseRef.current) {
          setConnectionState((current) => (current === "error" ? current : "idle"));
        }
      };
    }, 0);

    return () => {
      clearConnectTimer();
      clearPing();
      intentionalSocketCloseRef.current = true;
      if (socketRef.current) {
        const socket = socketRef.current;
        socketRef.current = null;
        if (socket.readyState === WebSocket.CONNECTING || socket.readyState === WebSocket.OPEN) {
          socket.close();
        }
      }
    };
  }, [accessToken, clearConnectTimer, clearPing, loadPermanentAvailability, selectedSport]);

  useEffect(() => {
    if (connectionState !== "connected") {
      return;
    }

    if (bookingMode === "Normal") {
      requestAvailability();
      return;
    }

    if (selectedDays.length > 0) {
      void loadPermanentAvailability();
      void loadUserExistingPermanentBookings();
    }
  }, [
    bookingMode,
    connectionState,
    loadPermanentAvailability,
    loadUserExistingPermanentBookings,
    requestAvailability,
    selectedDays.length,
  ]);

  const visibleSlots = useMemo(() => {
    return [...slots].sort((a, b) => canonicalSlotKey(a).localeCompare(canonicalSlotKey(b)));
  }, [slots]);

  const calculateTotal = useCallback(() => {
    const baseTotal = selectedSlots.reduce((sum, slot) => {
      return sum + normalizePrice(selectedSport?.price) * Math.max(1, slot.duration / 60);
    }, 0);

    if (bookingMode === "Permanent") {
      return baseTotal * Math.max(1, selectedDays.length) * 4;
    }

    return baseTotal;
  }, [bookingMode, selectedDays.length, selectedSlots, selectedSport?.price]);

  const populateConfirmationBookings = useCallback(async (bookings: ConfirmationBooking[]) => {
    if (bookings.length === 0) {
      setConfirmedBookings([]);
      return;
    }

    const missingQr = bookings.filter((booking) => !booking.qrCodeValue);
    if (missingQr.length === 0) {
      setConfirmedBookings(bookings);
      return;
    }

    setIsLoadingConfirmationQr(true);

    try {
      const hydrated = await Promise.all(
        bookings.map(async (booking) => {
          if (booking.qrCodeValue) {
            return booking;
          }

          try {
            const qrPayload = await getBookingQrCode(accessToken, booking.id);
            return {
              ...booking,
              qrCode: Boolean(qrPayload.qr_code),
              qrCodeValue: qrPayload.qr_code,
              venue: qrPayload.venue || booking.venue,
              sport: qrPayload.sport || booking.sport,
              time: qrPayload.time || booking.time,
            };
          } catch {
            return booking;
          }
        }),
      );

      setConfirmedBookings(hydrated);
    } finally {
      setIsLoadingConfirmationQr(false);
    }
  }, [accessToken]);

  const fetchLatestConfirmedBookings = useCallback(async (expectedCount: number) => {
    const payload = await getMyBookings(accessToken, {
      bookingType: bookingMode === "Permanent" ? "permanent" : "normal",
      page: 1,
      pageSize: 20,
    });

    const results = (Array.isArray(payload) ? payload : (payload.results ?? [])) as BookingApiRecord[];
    return results
      .map(mapBookingHistoryItem)
      .filter((booking) => {
        const sameVenue = booking.venueId === venue.id;
        const sameSport = booking.sportId === selectedSport?.id;
        const sameDate = bookingMode === "Permanent" || booking.bookingDate === selectedDate || booking.date === selectedDate;
        return sameVenue && sameSport && sameDate;
      })
      .slice(0, expectedCount);
  }, [accessToken, bookingMode, selectedDate, selectedSport?.id, venue.id]);

  const toggleDay = useCallback((dayId: number) => {
    setSelectedDays((current) => (current.includes(dayId) ? [] : [dayId]));
  }, []);

  const handleSelectSlot = useCallback(
    async (slot: TimeSlot) => {
      if (!selectedSport) {
        return;
      }

      const key = canonicalSlotKey(slot);
      const isSelected = selectedSlots.some((selected) => canonicalSlotKey(selected) === key);
      const isPermanent = bookingMode === "Permanent";

      if (isPermanent) {
        if (selectedDays.length === 0) {
          setErrorMessage("Select at least one day before choosing permanent booking slots.");
          return;
        }

        if (userExistingPermanentBookings.has(key)) {
          setErrorMessage("You already have a permanent booking for this time slot on one of the selected days.");
          return;
        }

        const availability = permanentAvailability[key];
        if (!isSelected && (!availability || !availability.available || availability.days_remaining === 0)) {
          setErrorMessage("This permanent slot is not available for the selected days.");
          return;
        }
      } else if (!isSelected && !slot.available) {
        return;
      }

      setErrorMessage(null);
      setFeedback(null);
      setIsHolding(true);

      try {
        if (isSelected) {
          setSelectedSlots((current) => current.filter((selected) => canonicalSlotKey(selected) !== key));
          setReleasingSlots((current) => new Set(current).add(key));

          const heldSlot = heldSlotsRef.current.get(key);
          if (heldSlot) {
            await releaseHeldSlot(heldSlot);
            heldSlotsRef.current.delete(key);
          }

          if (isPermanent) {
            await loadPermanentAvailability();
          } else {
            requestAvailability();
          }

          window.setTimeout(() => {
            setReleasingSlots((current) => {
              const next = new Set(current);
              next.delete(key);
              return next;
            });
          }, 800);
          return;
        }

        if (selectedSlots.length >= 4) {
          setErrorMessage("You can book up to 4 slots at once.");
          return;
        }

        const holdPayload = {
          sportId: selectedSport.id,
          date: isPermanent ? getTodayString() : selectedDate,
          startTime: slot.raw_start,
          endTime: slot.raw_end,
          isPermanent,
          selectedDays: isPermanent ? selectedDays : [],
        };

        await holdVenueSlot(accessToken, holdPayload);

        heldSlotsRef.current.set(key, {
          date: holdPayload.date,
          endTime: holdPayload.endTime,
          sportId: holdPayload.sportId,
          startTime: holdPayload.startTime,
          isPermanent,
          selectedDays: holdPayload.selectedDays,
        });
        setSelectedSlots((current) => [...current, slot]);

        if (isPermanent) {
          await loadPermanentAvailability();
        } else {
          requestAvailability();
        }
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : "Unable to update slot hold right now.");
      } finally {
        setIsHolding(false);
      }
    },
    [
      accessToken,
      bookingMode,
      loadPermanentAvailability,
      permanentAvailability,
      releaseHeldSlot,
      requestAvailability,
      selectedDate,
      selectedDays,
      selectedSlots,
      selectedSport,
      userExistingPermanentBookings,
    ],
  );

  const handleCreateBooking = useCallback(async () => {
    if (!selectedSport || selectedSlots.length === 0) {
      setErrorMessage("Choose at least one slot before continuing.");
      return;
    }

    if (bookingMode === "Permanent" && selectedDays.length === 0) {
      setErrorMessage("Select at least one day for permanent booking.");
      return;
    }

    setIsBooking(true);
    setFeedback(null);
    setErrorMessage(null);
    setConfirmedBookings([]);
    showLoading("Confirming booking...");

    try {
      const response = await createBrowserBooking(accessToken, {
        complexId: venue.id,
        gameId: selectedSport.id,
        bookingDate: selectedDate,
        bookingType: bookingMode,
        paymentMethod: "Card",
        selectedDays: bookingMode === "Permanent" ? selectedDays : undefined,
        slots: selectedSlots.map((slot) => ({
          start_time: slot.raw_start,
          end_time: slot.raw_end,
          duration: slot.duration,
          price: normalizePrice(selectedSport.price),
        })),
      });

      await releaseAllHeldSlots();
      clearSelectionState();
      if (bookingMode === "Normal") {
        requestAvailability();
      } else {
        await loadPermanentAvailability();
        await loadUserExistingPermanentBookings();
      }

      const createdCount = Array.isArray(response.bookings) ? response.bookings.length : selectedSlots.length;
      let nextConfirmedBookings = toConfirmationBookings(response);
      if (nextConfirmedBookings.length === 0) {
        nextConfirmedBookings = await fetchLatestConfirmedBookings(createdCount);
      }
      await populateConfirmationBookings(nextConfirmedBookings);
      setIsConfirmationModalOpen(nextConfirmedBookings.length > 0);
      setFeedback(
        bookingMode === "Permanent"
          ? `${createdCount} permanent booking slot(s) created for ${venue.name}.`
          : `${createdCount} booking slot(s) confirmed for ${venue.name}.`,
      );
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Booking failed. Please try again.");
    } finally {
      setIsBooking(false);
      hideLoading();
    }
  }, [
    accessToken,
    bookingMode,
    clearSelectionState,
    loadPermanentAvailability,
    loadUserExistingPermanentBookings,
    releaseAllHeldSlots,
    requestAvailability,
    selectedDate,
    selectedDays,
    selectedSlots,
    selectedSport,
    venue,
    fetchLatestConfirmedBookings,
    hideLoading,
    populateConfirmationBookings,
    showLoading,
  ]);

  return (
    <main className="min-h-screen overflow-x-hidden bg-[radial-gradient(circle_at_top,rgba(34,168,86,0.16),transparent_26%),linear-gradient(180deg,#07101d_0%,#0b1220_48%,#08101b_100%)] pt-3 text-white sm:pt-6 lg:pt-10">
      <section className="mx-auto w-full max-w-[1600px] px-0 pb-24 sm:px-4 lg:px-6 xl:px-8">
        <div className="bg-transparent lg:rounded-[2rem] lg:border lg:border-white/10 lg:bg-[#08101d]/92 lg:shadow-2xl lg:shadow-black/35">
          <div className="px-3 py-3 sm:px-5 sm:py-4 lg:border-b lg:border-white/10 lg:px-8 lg:py-5">
            <Link
              href={`/complexes/${venue.id}`}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to venue
            </Link>
            <div className="mt-4 grid gap-4 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-5">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--brand-primary)]">
                  Booking Workflow
                </p>
                <h1 className="mt-3 text-[2rem] font-semibold leading-tight text-white sm:text-3xl lg:text-4xl">
                  {venue.name}
                </h1>
                <p className="mt-3 flex items-center gap-2 text-sm text-slate-400">
                  <MapPin className="h-4 w-4 text-[var(--brand-primary)]" />
                  {venue.address || "Sri Lanka"}
                </p>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400 sm:text-base">
                  This web flow now follows the app rules: normal or permanent mode, multi-slot selection, live holds, tap-again release, and summary-driven confirmation.
                </p>
              </div>
              <div className="overflow-hidden rounded-[1.5rem] border border-white/10 bg-[#0A0F1C]">
                {venueImage ? (
                  <img src={venueImage} alt={venue.name} className="h-44 w-full object-cover sm:h-52" />
                ) : (
                  <div className="flex h-44 items-center justify-center text-sm text-slate-500 sm:h-52">
                    No venue image
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-4 px-3 pb-4 sm:px-5 sm:pb-5 lg:grid-cols-[0.8fr_1.2fr] lg:gap-0 lg:px-0 lg:pb-0">
            <aside className="space-y-4 lg:border-r lg:border-white/10 lg:p-8">
              <div className="rounded-[1.5rem] border border-white/10 bg-white/5 p-4 sm:p-5">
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
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Booking type</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-full border border-white/10 bg-black/20 p-1">
                    {(["Normal", "Permanent"] as BookingMode[]).map((mode) => {
                      const isActive = bookingMode === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setBookingMode(mode)}
                          className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                            isActive
                              ? "bg-[var(--brand-primary)] text-[#0F172A]"
                              : "text-slate-300 hover:bg-white/10"
                          }`}
                        >
                          {mode}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Pick sport</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(venue.sports ?? []).map((sport) => {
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

                {bookingMode === "Normal" ? (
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
                        onChange={(event) => setSelectedDate(event.target.value)}
                        className="w-full bg-transparent text-sm text-white outline-none [color-scheme:dark]"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="mt-6">
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Recurring days</p>
                    <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-7">
                      {dayOptions.map((day) => {
                        const isActive = selectedDays.includes(day.id);
                        return (
                          <button
                            key={day.id}
                            type="button"
                            onClick={() => toggleDay(day.id)}
                            className={`rounded-2xl border px-3 py-3 text-sm font-semibold transition-colors ${
                              isActive
                                ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[#0F172A]"
                                : "border-white/10 bg-black/20 text-slate-200 hover:bg-white/10"
                            }`}
                          >
                            {day.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-[1.5rem] border border-white/10 bg-[#0A0F1C]/90 p-4 sm:p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Booking summary</p>
                <div className="mt-4 space-y-3 text-sm text-slate-300">
                  <div className="flex items-center justify-between gap-3">
                    <span>Mode</span>
                    <span className="font-semibold text-white">{bookingMode}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span>Sport</span>
                    <span className="font-semibold text-white">{selectedSport?.name || "-"}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span>Date / days</span>
                    <span className="text-right font-semibold text-white">
                      {bookingMode === "Normal"
                        ? selectedDate
                        : selectedDays.length > 0
                          ? selectedDays.map((day) => dayOptions.find((option) => option.id === day)?.label).join(", ")
                          : "No days selected"}
                    </span>
                  </div>
                  {bookingMode === "Permanent" ? (
                    <div className="flex items-center justify-between gap-3">
                      <span>Recurring until</span>
                      <span className="font-semibold text-white">{getRecurringEndDateString(selectedDate)}</span>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between gap-3">
                    <span>Slots</span>
                    <span className="font-semibold text-white">{selectedSlots.length} selected</span>
                  </div>
                  <div className="border-t border-white/10 pt-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Selected times</p>
                    {selectedSlots.length > 0 ? (
                      <div className="mt-3 space-y-2">
                        {selectedSlots.map((slot) => (
                          <div key={`summary-${canonicalSlotKey(slot)}`} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                            <span className="text-white">{slot.start} - {slot.end}</span>
                            <button
                              type="button"
                              onClick={() => void handleSelectSlot(slot)}
                              className="text-xs font-semibold text-[var(--brand-primary)]"
                            >
                              Release
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-slate-500">No slots selected yet.</p>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                    <span className="font-semibold text-white">Total</span>
                    <span className="text-lg font-semibold text-[var(--brand-primary)]">
                      LKR {currencyFormatter.format(calculateTotal())}
                      {bookingMode === "Permanent" ? " / month" : ""}
                    </span>
                  </div>
                </div>

                {feedback ? (
                  <div className="mt-5 rounded-2xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                    {feedback}
                  </div>
                ) : null}

                {false && (isLoadingConfirmationQr || confirmedBookings.length > 0) ? (
                  <div className="mt-5 rounded-[1.5rem] border border-white/10 bg-[#08111d] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                          Post-booking pass
                        </p>
                        <h3 className="mt-2 text-lg font-semibold text-white">
                          QR code{confirmedBookings.length === 1 ? "" : "s"} ready
                        </h3>
                      </div>
                      <QrCode className="h-5 w-5 text-[var(--brand-primary)]" />
                    </div>

                    {isLoadingConfirmationQr ? (
                      <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
                        <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" />
                        Preparing booking QR code{confirmedBookings.length === 1 ? "" : "s"}...
                      </div>
                    ) : (
                      <div className="mt-4 space-y-4">
                        {confirmedBookings.map((booking, index) => (
                          <div key={`confirmation-${booking.id}`} className="rounded-[1.25rem] border border-white/10 bg-white/5 p-4">
                            <div className="flex items-center justify-between gap-3">
                              <div>
                                <p className="text-sm font-semibold text-white">
                                  Slot {index + 1} · #{booking.id}
                                </p>
                                <p className="mt-1 text-xs text-slate-400">
                                  {booking.venue} · {booking.sport}
                                </p>
                              </div>
                              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
                                Confirmed
                              </span>
                            </div>
                            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                              <div className="space-y-2 text-sm text-slate-300">
                                <p className="inline-flex items-center gap-2">
                                  <Clock3 className="h-4 w-4 text-[var(--brand-primary)]" />
                                  {booking.time}
                                </p>
                                <p>{booking.date}</p>
                              </div>
                              {booking.qrCodeValue ? (
                                <div className="rounded-[1.2rem] bg-white p-3">
                                  <QRCodeSVG value={booking.qrCodeValue} size={124} />
                                </div>
                              ) : (
                                <div className="rounded-[1.2rem] border border-dashed border-white/10 px-4 py-6 text-center text-sm text-slate-400">
                                  QR code unavailable
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                        <Link
                          href="/bookings"
                          className="inline-flex w-full items-center justify-center rounded-full border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                        >
                          Open booking history
                        </Link>
                      </div>
                    )}
                  </div>
                ) : null}

                {errorMessage ? (
                  <div className="mt-5 rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                    {errorMessage}
                  </div>
                ) : null}

                <button
                  type="button"
                  onClick={() => void handleCreateBooking()}
                  disabled={selectedSlots.length === 0 || isBooking || isHolding}
                  className="mt-6 hidden w-full items-center justify-center gap-2 rounded-full bg-[var(--brand-primary)] px-6 py-3.5 font-semibold text-[#0F172A] transition-colors hover:bg-[#00B8E6] disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300 lg:inline-flex"
                >
                  {isBooking ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  {isBooking ? "Confirming booking..." : "Continue"}
                </button>
              </div>
            </aside>

            <section className="lg:p-8">
              <div className="rounded-[1.5rem] border border-white/10 bg-[#0A0F1C]/65 p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Availability</p>
                    <h2 className="mt-2 text-xl font-semibold text-white sm:text-2xl">
                      {selectedSport ? `${selectedSport.name} slots` : "Choose a sport"}
                    </h2>
                  </div>
                  {bookingMode === "Normal" ? (
                    <button
                      type="button"
                    onClick={() => {
                      showLoading("Refreshing slots...");
                      requestAvailability();
                    }}
                      className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                    >
                      Refresh
                    </button>
                  ) : (
                    <button
                      type="button"
                    onClick={() => {
                      showLoading("Refreshing slots...");
                      void loadPermanentAvailability().finally(() => hideLoading());
                    }}
                      className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                    >
                      Refresh
                    </button>
                  )}
                </div>

                {(isLoadingSlots || isLoadingPermanent) && (
                  <div className="mt-5 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" />
                    Loading current availability...
                  </div>
                )}

                <div className="mt-6 grid gap-3 grid-cols-2 xl:grid-cols-3">
                  {visibleSlots.length === 0 ? (
                    <div className="col-span-full rounded-[1.5rem] border border-white/10 bg-[#08111d] px-6 py-12 text-center">
                      <p className="text-lg font-semibold text-white">
                        {bookingMode === "Permanent"
                          ? selectedDays.length === 0
                            ? "Select recurring days to load permanent availability."
                            : "No permanent slots loaded yet."
                          : connectionState === "connecting"
                            ? "Connecting to live slots..."
                            : "No slots loaded yet."}
                      </p>
                    </div>
                  ) : (
                    visibleSlots.map((slot) => {
                      const key = canonicalSlotKey(slot);
                      const isSelected = selectedSlots.some((selected) => canonicalSlotKey(selected) === key);
                      const permanentMeta = permanentAvailability[key];
                      const isUnavailable =
                        bookingMode === "Permanent"
                          ? userExistingPermanentBookings.has(key) ||
                            (!isSelected && (!permanentMeta || !permanentMeta.available || permanentMeta.days_remaining === 0))
                          : !isSelected && !slot.available;
                      const isDisabled = (!isSelected && isUnavailable) || isHolding || isBooking;
                      const isReleasing = releasingSlots.has(key);

                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => void handleSelectSlot(slot)}
                          disabled={isDisabled}
                          className={`min-w-0 rounded-[1.2rem] border px-3 py-3 text-left transition-colors sm:px-4 sm:py-4 ${
                            isSelected
                              ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/12"
                              : isUnavailable && !isReleasing
                                ? "border-white/10 bg-[#050A13] opacity-70"
                                : "border-white/10 bg-[#0A0F1C]/80 hover:border-[var(--brand-primary)]/35"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-sm font-semibold text-white sm:text-base">{slot.start}</span>
                            <span
                              className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] sm:px-2.5 sm:text-[11px] ${
                                isSelected
                                  ? "bg-[var(--brand-primary)]/18 text-[var(--brand-primary)]"
                                  : isUnavailable
                                    ? "bg-slate-500/15 text-slate-400"
                                    : "bg-emerald-500/15 text-emerald-300"
                              }`}
                            >
                              {isSelected ? "Selected" : isUnavailable ? "Unavailable" : "Available"}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-slate-400 sm:mt-2 sm:text-sm">{slot.end}</p>
                          <p className="mt-3 text-xs leading-5 text-slate-300 sm:mt-4 sm:text-sm">
                            {isSelected
                              ? "Tap again to release this hold."
                              : bookingMode === "Permanent"
                                ? userExistingPermanentBookings.has(key)
                                  ? "Already permanently booked by you."
                                  : permanentMeta
                                    ? permanentMeta.available
                                      ? `${permanentMeta.days_remaining}/${permanentMeta.total_days_checked} days available`
                                      : permanentMeta.first_available_date
                                        ? `Next availability: ${permanentMeta.first_available_date}`
                                        : "Fully booked on selected days."
                                    : "Waiting for permanent availability."
                                : slot.disabled_reason || `${slot.available_courts ?? 0} of ${slot.total_courts ?? 0} courts open`}
                          </p>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>
      </section>

      {isConfirmationModalOpen ? (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#020617]/85 px-4 py-6 backdrop-blur-sm">
          <div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-[2rem] border border-white/10 bg-[#08101d] p-5 shadow-2xl shadow-black/40 sm:p-6">
            <button
              type="button"
              onClick={() => setIsConfirmationModalOpen(false)}
              className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-200 transition-colors hover:bg-white/10"
            >
              <CircleX className="h-5 w-5" />
            </button>

            <div className="pr-12">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--brand-primary)]">
                Booking Confirmation
              </p>
              <h2 className="mt-3 text-2xl font-semibold text-white sm:text-3xl">
                {confirmedBookings.length === 1 ? "Your booking is confirmed" : "Your bookings are confirmed"}
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Present this QR code at the venue check-in desk and keep it available until staff verification is complete.
              </p>
            </div>

            {isLoadingConfirmationQr ? (
              <div className="mt-6 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-sm text-slate-300">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" />
                Preparing booking QR code{confirmedBookings.length === 1 ? "" : "s"}...
              </div>
            ) : (
              <div className="mt-6 grid gap-4">
                {confirmedBookings.map((booking, index) => (
                  <div key={`confirmation-modal-${booking.id}`} className="rounded-[1.5rem] border border-white/10 bg-white/5 p-4 sm:p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-[var(--brand-primary)]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-primary)]">
                            Slot {index + 1}
                          </span>
                          <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
                            Confirmed
                          </span>
                        </div>
                        <p className="mt-3 text-lg font-semibold text-white">{booking.venue}</p>
                        <p className="mt-1 text-sm text-slate-400">{booking.sport}</p>
                        <div className="mt-4 space-y-2 text-sm text-slate-300">
                          <p className="inline-flex items-center gap-2">
                            <Clock3 className="h-4 w-4 text-[var(--brand-primary)]" />
                            {booking.time}
                          </p>
                          <p>{booking.date}</p>
                        </div>
                      </div>
                      {booking.qrCodeValue ? (
                        <div className="flex items-center justify-center rounded-[1.25rem] bg-white p-3">
                          <QRCodeSVG value={booking.qrCodeValue} size={148} />
                        </div>
                      ) : (
                        <div className="rounded-[1.25rem] border border-dashed border-white/10 px-5 py-8 text-center text-sm text-slate-400">
                          QR code unavailable
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => setIsConfirmationModalOpen(false)}
                    className="inline-flex flex-1 items-center justify-center rounded-full border border-white/10 bg-white/5 px-5 py-3 font-semibold text-white transition-colors hover:bg-white/10"
                  >
                    Close
                  </button>
                  <Link
                    href="/bookings"
                    onClick={() => showLoading("Opening booking history...")}
                    className="inline-flex flex-1 items-center justify-center rounded-full bg-[var(--brand-primary)] px-5 py-3 font-semibold text-[#0F172A] transition-colors hover:bg-[#00B8E6]"
                  >
                    Open booking history
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#07101d]/95 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-[1600px] items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
              {selectedSlots.length === 0 ? "No slots selected" : `${selectedSlots.length} slot${selectedSlots.length === 1 ? "" : "s"} selected`}
            </p>
            <p className="mt-1 text-sm font-semibold text-white">
              LKR {currencyFormatter.format(calculateTotal())}
              {bookingMode === "Permanent" ? " / month" : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCreateBooking()}
            disabled={selectedSlots.length === 0 || isBooking || isHolding}
            className="inline-flex min-w-[12rem] items-center justify-center gap-2 rounded-full bg-[var(--brand-primary)] px-5 py-3 font-semibold text-[#0F172A] transition-colors hover:bg-[#00B8E6] disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300"
          >
            {isBooking ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {isBooking ? "Confirming..." : "Continue"}
          </button>
        </div>
      </div>
    </main>
  );
}
