"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  ChevronRight,
  Clock3,
  Loader2,
  MapPin,
  QrCode,
  Ticket,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  getBookingQrCode,
  getMyBookings,
  mapBookingHistoryItem,
  type BookingApiRecord,
  type BookingHistoryItem,
} from "@/lib/sportynix-bookings";

type BookingType = "normal" | "permanent";
type BookingStatus = "all" | "upcoming" | "confirmed" | "pending" | "playing" | "completed" | "cancelled" | "no-show";

const bookingTypeOptions: Array<{ label: string; value: BookingType }> = [
  { label: "Normal", value: "normal" },
  { label: "Permanent", value: "permanent" },
];

const statusOptions: Array<{ label: string; value: BookingStatus }> = [
  { label: "All", value: "all" },
  { label: "Upcoming", value: "upcoming" },
  { label: "Confirmed", value: "confirmed" },
  { label: "Pending", value: "pending" },
  { label: "Playing", value: "playing" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
  { label: "No-show", value: "no-show" },
];

function getBookingTimestamp(item: BookingHistoryItem) {
  const value = item.bookingDate || item.date;
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function canShowQr(item: BookingHistoryItem) {
  return !["cancelled", "completed", "no-show"].includes(item.status);
}

function formatStatusLabel(status: string) {
  return status.replace(/-/g, " ");
}

export default function BookingsClient() {
  const router = useRouter();
  const { accessToken, isAuthenticated, isReady } = useAuth();
  const [bookingType, setBookingType] = useState<BookingType>("normal");
  const [status, setStatus] = useState<BookingStatus>("all");
  const [bookings, setBookings] = useState<BookingHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [nextPage, setNextPage] = useState<number | null>(null);
  const [selectedQrBooking, setSelectedQrBooking] = useState<BookingHistoryItem | null>(null);
  const [isLoadingQr, setIsLoadingQr] = useState(false);

  useEffect(() => {
    if (isReady && !isAuthenticated) {
      router.replace("/auth/sign-in?next=%2Fbookings");
    }
  }, [isAuthenticated, isReady, router]);

  const loadBookings = useCallback(async (page: number, append: boolean) => {
    if (!accessToken) {
      return;
    }

    if (append) {
      setIsLoadingMore(true);
    } else {
      setIsLoading(true);
      setErrorMessage(null);
    }

    try {
      const payload = await getMyBookings(accessToken, {
        bookingType,
        status,
        page,
        pageSize: 20,
      });

      const normalizedPayload = Array.isArray(payload)
        ? { results: payload, next: null }
        : payload;
      const results = (normalizedPayload.results ?? []) as BookingApiRecord[];
      const mapped = results
        .map(mapBookingHistoryItem)
        .sort((left, right) => getBookingTimestamp(right) - getBookingTimestamp(left));

      setBookings((current) => (append ? [...current, ...mapped.filter((item) => !current.some((existing) => existing.id === item.id))] : mapped));

      if (normalizedPayload.next) {
        setNextPage(page + 1);
      } else {
        setNextPage(null);
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to load booking history.");
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, [accessToken, bookingType, status]);

  useEffect(() => {
    if (!accessToken || !isAuthenticated) {
      return;
    }

    void loadBookings(1, false);
  }, [accessToken, isAuthenticated, loadBookings]);

  const handleOpenQr = useCallback(async (booking: BookingHistoryItem) => {
    if (!accessToken) {
      return;
    }

    setIsLoadingQr(true);

    try {
      const qrPayload = await getBookingQrCode(accessToken, booking.id);
      setSelectedQrBooking({
        ...booking,
        qrCode: Boolean(qrPayload.qr_code),
        qrCodeValue: qrPayload.qr_code,
        venue: qrPayload.venue || booking.venue,
        sport: qrPayload.sport || booking.sport,
        time: qrPayload.time || booking.time,
      });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to load booking QR code.");
    } finally {
      setIsLoadingQr(false);
    }
  }, [accessToken]);

  const visibleStatusOptions = useMemo(() => {
    if (bookingType === "normal") {
      return statusOptions.filter((option) => !["confirmed", "pending", "playing"].includes(option.value));
    }

    return statusOptions;
  }, [bookingType]);

  if (!isReady || !isAuthenticated || !accessToken) {
    return null;
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(34,168,86,0.14),transparent_28%),linear-gradient(180deg,#08101b_0%,#0b1220_52%,#08101d_100%)] pt-20 text-white">
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-[0.78fr_1.22fr]">
            <aside className="space-y-6">
              <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6 backdrop-blur">
                <span className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/10 px-4 py-1.5 text-sm font-semibold text-[var(--brand-primary)]">
                  <Ticket className="h-4 w-4" />
                  Booking history
                </span>
                <h1 className="mt-5 text-3xl font-semibold text-white sm:text-4xl">
                  Your website bookings, passes, and QR codes.
                </h1>
                <p className="mt-4 text-sm leading-6 text-slate-300 sm:text-base">
                  This view now covers the signed-in history flow that already exists in the mobile app, including booking filters and active booking QR access.
                </p>

                <div className="mt-6 space-y-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Booking type</p>
                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-full border border-white/10 bg-black/20 p-1">
                      {bookingTypeOptions.map((option) => {
                        const isActive = option.value === bookingType;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => {
                              setBookingType(option.value);
                              setStatus("all");
                              setSelectedQrBooking(null);
                            }}
                            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                              isActive ? "bg-[var(--brand-primary)] text-[#0F172A]" : "text-slate-300 hover:bg-white/10"
                            }`}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Status</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {visibleStatusOptions.map((option) => {
                        const isActive = option.value === status;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => {
                              setStatus(option.value);
                              setSelectedQrBooking(null);
                            }}
                            className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                              isActive
                                ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[#0F172A]"
                                : "border-white/10 bg-black/20 text-slate-200 hover:bg-white/10"
                            }`}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-[2rem] border border-white/10 bg-[#0A0F1C]/90 p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Active QR panel</p>
                {isLoadingQr ? (
                  <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" />
                    Loading QR code...
                  </div>
                ) : selectedQrBooking?.qrCodeValue ? (
                    <div className="mt-4 rounded-[1.5rem] border border-white/10 bg-white/5 p-5">
                      <div className="rounded-[1.25rem] bg-white p-4">
                        <QRCodeSVG value={selectedQrBooking.qrCodeValue} size={220} />
                      </div>
                    <div className="mt-4 space-y-2 text-sm text-slate-300">
                      <p className="font-semibold text-white">{selectedQrBooking.venue}</p>
                      <p>{selectedQrBooking.sport}</p>
                      <p>{selectedQrBooking.date}</p>
                      <p>{selectedQrBooking.time}</p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 rounded-[1.5rem] border border-dashed border-white/10 px-4 py-8 text-center text-sm text-slate-400">
                    Select an active booking to display its QR code here.
                  </div>
                )}
              </div>
            </aside>

            <section className="rounded-[2rem] border border-white/10 bg-[#08101d]/92 p-5 shadow-2xl shadow-black/30 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Results</p>
                  <h2 className="mt-2 text-2xl font-semibold text-white">
                    {bookings.length} booking{bookings.length === 1 ? "" : "s"}
                  </h2>
                </div>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  Dashboard
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>

              {errorMessage ? (
                <div className="mt-5 rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                  {errorMessage}
                </div>
              ) : null}

              {isLoading ? (
                <div className="mt-8 flex min-h-[18rem] items-center justify-center gap-3 rounded-[1.5rem] border border-white/10 bg-white/5 text-sm text-slate-300">
                  <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-primary)]" />
                  Loading bookings...
                </div>
              ) : bookings.length === 0 ? (
                <div className="mt-8 rounded-[1.5rem] border border-white/10 bg-white/5 px-6 py-14 text-center">
                  <p className="text-lg font-semibold text-white">No bookings found for this filter.</p>
                  <p className="mt-3 text-sm text-slate-400">
                    Try another status or create a new booking from the complexes dashboard.
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  {bookings.map((booking) => (
                    <article key={booking.id} className="rounded-[1.5rem] border border-white/10 bg-white/5 p-4 sm:p-5">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[var(--brand-primary)]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-primary)]">
                              {booking.isPermanent ? "Permanent" : "Normal"}
                            </span>
                            <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-200">
                              {formatStatusLabel(booking.status)}
                            </span>
                          </div>
                          <h3 className="mt-3 text-xl font-semibold text-white">{booking.venue}</h3>
                          <p className="mt-1 text-sm text-slate-300">{booking.sport}</p>
                          <div className="mt-4 grid gap-2 text-sm text-slate-400 sm:grid-cols-2">
                            <p className="inline-flex items-center gap-2">
                              <CalendarDays className="h-4 w-4 text-[var(--brand-primary)]" />
                              {booking.date}
                            </p>
                            <p className="inline-flex items-center gap-2">
                              <Clock3 className="h-4 w-4 text-[var(--brand-primary)]" />
                              {booking.time}
                            </p>
                            <p className="inline-flex items-center gap-2 sm:col-span-2">
                              <MapPin className="h-4 w-4 text-[var(--brand-primary)]" />
                              {booking.location}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col gap-3 lg:items-end">
                          <p className="text-lg font-semibold text-white">{booking.formattedPrice}</p>
                          {canShowQr(booking) ? (
                            <button
                              type="button"
                              onClick={() => void handleOpenQr(booking)}
                              className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--brand-primary)] px-5 py-2.5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#00B8E6]"
                            >
                              <QrCode className="h-4 w-4" />
                              Show QR
                            </button>
                          ) : (
                            <span className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-400">
                              QR not active
                            </span>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}

                  {nextPage ? (
                    <button
                      type="button"
                      onClick={() => void loadBookings(nextPage, true)}
                      disabled={isLoadingMore}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-5 py-3 font-semibold text-white transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isLoadingMore ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      {isLoadingMore ? "Loading more..." : "Load more"}
                    </button>
                  ) : null}
                </div>
              )}
            </section>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
