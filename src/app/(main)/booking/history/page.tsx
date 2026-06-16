"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  Calendar, Clock, Landmark, Trophy, ArrowLeft, 
  X, AlertTriangle, CheckCircle2, Ticket 
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { fetchWithAuth } from "@/lib/api";
import { baseUrl } from "@/lib/config";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";

interface Booking {
  id: string;
  venue: string;
  sport: string;
  court: string;
  date: string;
  time: string;
  duration: string;
  price: number;
  status: string;
  image: string;
  location: string;
  formatted_price: string;
  can_cancel: boolean;
  qr_code?: string;
  start_time?: string;
  is_permanent?: boolean;
}

export default function BookingHistoryPage() {
  const router = useRouter();
  const { token } = useAuth();

  const [bookingType, setBookingType] = useState<"normal" | "permanent">("normal");
  const [activeTab, setActiveTab] = useState<string>("all");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal State
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [showQRModal, setShowQRModal] = useState(false);
  const [qrCodeData, setQrCodeData] = useState<string | null>(null);
  const [isLoadingQR, setIsLoadingQR] = useState(false);

  // Cancellation Modal State
  const [cancellingBooking, setCancellingBooking] = useState<Booking | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchBookings = async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const statusParam = activeTab !== "all" ? `&status=${activeTab}` : "";
      const url = `${baseUrl}/api/my-bookings/?booking_type=${bookingType}${statusParam}`;
      const response = await fetchWithAuth(url);
      
      if (response.ok) {
        const data = await response.json();
        const results = data.results || data || [];

        // Normalize transformed data to match state structure
        const normalized = results.map((b: any) => {
          const rawStatus = b.status || b.booking_status || b.state || "pending";
          const normalizedStatus = String(rawStatus).toLowerCase().replace(/_/g, "-");
          
          return {
            id: String(b.id),
            venue: b.venue || b.complex_id?.name || "Unknown Venue",
            sport: b.sport || b.game_id?.name || "Sports",
            court: b.court || b.court_number || "N/A",
            date: b.date || b.booking_date || "N/A",
            time: b.time || `${b.start_time} - ${b.end_time}`,
            duration: String(b.duration || 60),
            price: b.price || 0,
            status: normalizedStatus,
            image: b.image || "https://images.unsplash.com/photo-1541252260730-0412e8e2108e?auto=format&fit=crop&w=300&q=80",
            location: b.location || b.venue_address || "Venue Address",
            formatted_price: b.formatted_price || `Rs ${b.price || 0}`,
            can_cancel: b.can_cancel !== undefined ? b.can_cancel : ["confirmed", "pending", "upcoming"].includes(normalizedStatus),
            qr_code: b.qr_code,
            start_time: b.start_time,
            is_permanent: b.is_permanent || false,
          };
        });

        // Sort: newest bookings first
        normalized.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setBookings(normalized);
      } else {
        setError("Failed to fetch bookings. Status: " + response.status);
      }
    } catch (err) {
      console.error(err);
      setError("An error occurred while fetching bookings.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchBookings();
    }
  }, [token, bookingType, activeTab]);

  const loadQRCode = async (booking: Booking) => {
    setSelectedBooking(booking);
    setShowQRModal(true);
    setQrCodeData(null);
    setIsLoadingQR(true);
    try {
      const response = await fetchWithAuth(`${baseUrl}/api/my-bookings/${booking.id}/qr_code/`);
      if (response.ok) {
        const data = await response.json();
        setQrCodeData(data.qr_code || booking.id);
      } else {
        // Fallback to booking ID if API returns error
        setQrCodeData(booking.qr_code || booking.id);
      }
    } catch (err) {
      console.error(err);
      setQrCodeData(booking.qr_code || booking.id);
    } finally {
      setIsLoadingQR(false);
    }
  };

  const getCancellationDeduction = (booking: Booking) => {
    if (!booking.date || !booking.start_time) return 50;
    try {
      // Parse booking date and time
      const timePart = booking.start_time.split(" ")[0]; // e.g. "06:00"
      const period = booking.start_time.toLowerCase().includes("pm") ? "pm" : "am";
      
      let [hours, minutes] = timePart.split(":").map(Number);
      if (period === "pm" && hours < 12) hours += 12;
      if (period === "am" && hours === 12) hours = 0;

      const [year, month, day] = booking.date.split("-").map(Number);
      const bookingDate = new Date(year, month - 1, day, hours, minutes);

      const diffMs = bookingDate.getTime() - Date.now();
      const twoHoursMs = 2 * 60 * 60 * 1000;
      return diffMs > twoHoursMs ? 50 : 150;
    } catch (e) {
      return 50;
    }
  };

  const triggerCancelBooking = async () => {
    if (!cancellingBooking) return;
    setIsCancelling(true);
    try {
      const response = await fetchWithAuth(`${baseUrl}/api/bookings/${cancellingBooking.id}/cancel/`, {
        method: "POST",
      });
      if (response.ok) {
        setCancellingBooking(null);
        await fetchBookings();
      } else {
        const data = await response.json().catch(() => ({}));
        alert(data.detail || data.error || "Failed to cancel booking.");
      }
    } catch (err) {
      console.error(err);
      alert("Failed to cancel booking. Please try again.");
    } finally {
      setIsCancelling(false);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "confirmed":
      case "approved":
        return "bg-green-500/10 text-green-400 border-green-500/20";
      case "pending":
        return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
      case "completed":
        return "bg-blue-500/10 text-blue-400 border-blue-500/20";
      case "cancelled":
        return "bg-red-500/10 text-red-500 border-red-500/20";
      default:
        return "bg-zinc-500/10 text-zinc-400 border-zinc-800";
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto px-4 py-6">
      
      {/* Back to discovery header */}
      <div className="flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center text-zinc-400 hover:text-green-500 transition gap-2 text-sm font-semibold">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>
        <h1 className="text-xl font-black text-white uppercase tracking-wider">Booking History</h1>
      </div>

      {/* Switches & Filters Container */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-zinc-950 p-2.5 rounded-2xl border border-zinc-900 shadow-inner">
        
        {/* Booking Type Selector */}
        <div className="flex gap-2 w-full md:w-auto">
          <button 
            onClick={() => { setBookingType("normal"); setActiveTab("all"); }}
            className={`flex-1 md:flex-none px-6 py-2 rounded-xl text-xs uppercase font-extrabold tracking-wider transition ${
              bookingType === "normal" 
                ? "bg-green-600 text-white shadow-lg shadow-green-600/10" 
                : "text-zinc-400 hover:text-white hover:bg-zinc-900/50"
            }`}
          >
            Single Slots
          </button>
          <button 
            onClick={() => { setBookingType("permanent"); setActiveTab("all"); }}
            className={`flex-1 md:flex-none px-6 py-2 rounded-xl text-xs uppercase font-extrabold tracking-wider transition ${
              bookingType === "permanent" 
                ? "bg-green-600 text-white shadow-lg shadow-green-600/10" 
                : "text-zinc-400 hover:text-white hover:bg-zinc-900/50"
            }`}
          >
            Permanent Schedules
          </button>
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap gap-2 w-full md:w-auto justify-start md:justify-end">
          {["all", "upcoming", "completed", "cancelled"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize border transition ${
                activeTab === tab 
                  ? "bg-green-500/10 text-green-400 border-green-500/30" 
                  : "bg-zinc-900/40 text-zinc-400 border-zinc-800/80 hover:text-zinc-200"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

      </div>

      {/* Bookings Feed */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div className="w-10 h-10 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-zinc-500 text-xs animate-pulse">Fetching bookings...</p>
        </div>
      ) : error ? (
        <div className="text-center py-12 glass rounded-2xl border border-zinc-800 space-y-3">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto" />
          <p className="text-zinc-300 text-sm">{error}</p>
          <button onClick={fetchBookings} className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl text-xs transition">
            Retry
          </button>
        </div>
      ) : bookings.length === 0 ? (
        <div className="text-center py-16 glass rounded-3xl border border-zinc-800 space-y-2 bg-zinc-950/20">
          <Calendar className="w-12 h-12 text-zinc-600 mx-auto" />
          <p className="text-zinc-400 text-sm font-semibold">No bookings found</p>
          <p className="text-zinc-500 text-xs">Book courts or fields from the Discovery dashboard</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bookings.map((booking) => (
            <div 
              key={booking.id}
              className="booking-history-card rounded-2xl border border-zinc-800 overflow-hidden flex flex-col p-4 bg-zinc-950/20 justify-between space-y-4"
            >
              <div className="flex items-start gap-4">
                {/* Image */}
                <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 border border-zinc-800">
                  <img src={booking.image} alt={booking.venue} className="w-full h-full object-cover" />
                </div>
                
                {/* Details */}
                <div className="flex-1 space-y-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-0.5 rounded text-[10px] uppercase font-black border tracking-wider ${getStatusBadgeClass(booking.status)}`}>
                      {booking.status}
                    </span>
                    <span className="text-xs font-black text-green-400">{booking.formatted_price}</span>
                  </div>
                  
                  <h3 className="text-sm font-extrabold text-white truncate leading-tight pt-1">
                    {booking.venue}
                  </h3>
                  
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-400 pt-0.5">
                    <div className="flex items-center gap-1">
                      <Trophy className="w-3.5 h-3.5 text-green-500" />
                      <span className="font-semibold">{booking.sport} ({booking.court})</span>
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-400">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-green-500" />
                      <span>{booking.date}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-green-500" />
                      <span>{booking.time}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2 border-t border-zinc-900">
                <button
                  onClick={() => loadQRCode(booking)}
                  className="flex-1 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5"
                >
                  <Ticket className="w-3.5 h-3.5 text-green-400" />
                  <span>View Ticket QR</span>
                </button>
                
                {booking.can_cancel && (
                  <button
                    onClick={() => setCancellingBooking(booking)}
                    className="px-3.5 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 font-bold rounded-xl text-xs transition flex items-center justify-center gap-1"
                  >
                    Cancel
                  </button>
                )}
              </div>

            </div>
          ))}
        </div>
      )}

      {/* QR Ticket Modal Overlay */}
      {showQRModal && selectedBooking && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="glass rounded-3xl border border-zinc-800 max-w-sm w-full p-6 space-y-6 text-center bg-zinc-950 shadow-2xl relative">
            <button 
              onClick={() => { setShowQRModal(false); setSelectedBooking(null); }}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1.5 pt-4">
              <h3 className="text-lg font-black text-white uppercase tracking-wider">Slot QR Code</h3>
              <p className="text-xs text-zinc-400">Scan this code at the venue booking counter</p>
            </div>

            {/* QR Code Block */}
            <div className="w-48 h-48 mx-auto bg-white p-4 rounded-2xl flex items-center justify-center border border-zinc-800 shadow-inner">
              {isLoadingQR ? (
                <div className="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
              ) : qrCodeData ? (
                <QRCodeSVG value={qrCodeData} size={160} />
              ) : (
                <span className="text-zinc-500 text-xs">No code generated</span>
              )}
            </div>

            {/* Ticket Details */}
            <div className="text-left bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-4 space-y-2.5 text-xs">
              <div className="flex justify-between border-b border-zinc-800/60 pb-1.5">
                <span className="text-zinc-500">Venue</span>
                <span className="text-white font-bold truncate max-w-[180px]">{selectedBooking.venue}</span>
              </div>
              <div className="flex justify-between border-b border-zinc-800/60 pb-1.5">
                <span className="text-zinc-500">Sport</span>
                <span className="text-white font-bold">{selectedBooking.sport} ({selectedBooking.court})</span>
              </div>
              <div className="flex justify-between border-b border-zinc-800/60 pb-1.5">
                <span className="text-zinc-500">Date</span>
                <span className="text-white font-bold">{selectedBooking.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Time</span>
                <span className="text-white font-bold">{selectedBooking.time}</span>
              </div>
            </div>

            <button
              onClick={() => { setShowQRModal(false); setSelectedBooking(null); }}
              className="w-full py-3 bg-green-600 hover:bg-green-700 text-white font-extrabold rounded-2xl text-xs transition"
            >
              Done / Close
            </button>
          </div>
        </div>
      )}

      {/* Cancellation Confirmation Modal */}
      {cancellingBooking && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="glass rounded-3xl border border-zinc-800 max-w-sm w-full p-6 space-y-5 text-center bg-zinc-950 shadow-2xl relative">
            <X 
              className="w-12 h-12 text-red-500 mx-auto bg-red-500/10 p-2.5 rounded-full border border-red-500/20"
            />
            
            <div className="space-y-1.5">
              <h3 className="text-lg font-black text-white uppercase tracking-wider">Cancel Booking?</h3>
              <p className="text-xs text-zinc-400">Are you sure you want to cancel this booking?</p>
            </div>

            {/* Warning Message Box */}
            <div className="p-4 rounded-2xl bg-yellow-500/5 border border-yellow-500/10 text-left flex gap-3 text-xs">
              <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold text-yellow-500 block">Deduction Penalty</span>
                <span className="text-zinc-400 block leading-normal">
                  Canceling this booking will deduct <strong className="text-white">-{getCancellationDeduction(cancellingBooking)} points</strong> from your account profile according to venue guidelines:
                </span>
                <span className="text-zinc-500 text-[10px] block leading-tight pt-1">
                  - &gt; 2 hours: -50 pts<br />
                  - &lt; 2 hours: -150 pts
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={() => setCancellingBooking(null)}
                className="flex-1 py-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white font-bold rounded-2xl text-xs transition"
              >
                Go Back
              </button>
              
              <button
                onClick={triggerCancelBooking}
                disabled={isCancelling}
                className="flex-1 py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-extrabold rounded-2xl text-xs transition"
              >
                {isCancelling ? "Canceling..." : "Yes, Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
