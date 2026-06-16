"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { 
  Calendar as CalendarIcon, Clock, CheckCircle2, AlertTriangle, 
  ChevronLeft, Users, Phone, ShieldCheck, Check, Info, ShieldAlert, X, MapPin
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { fetchWithAuth } from "@/lib/api";
import { baseUrl } from "@/lib/config";
import { addMonths, format, eachDayOfInterval, isSameDay, addDays, parseISO } from "date-fns";
import { QRCodeSVG } from "qrcode.react";

interface TimeSlot {
  start: string;
  end: string;
  duration: number;
  raw_start: string;
  raw_end: string;
  slot_key: string;
  available: boolean;
  disabled_reason?: string;
  is_past_time?: boolean;
  is_fully_booked?: boolean;
  is_held?: boolean;
  is_already_booked?: boolean;
  available_courts?: number;
  total_days?: number;
  days_remaining?: number;
}

interface Sport {
  id: number;
  name: string;
  price: number;
  image?: string;
  average_rating?: number;
}

interface Venue {
  id: number;
  name: string;
  address: string;
  image_url?: string;
  imageUrl?: string;
  rating?: number;
}

interface Team {
  id: number;
  name: string;
  member_count: number;
}

interface ConfirmedBooking {
  id: number;
  qr_code: string;
  start_time: string;
  end_time: string;
  price: number;
  duration: number;
  booking_date: string;
  team?: {
    id: number;
    name: string;
  };
}

const DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function BookingPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { token, user, refreshUser } = useAuth();

  const sportId = searchParams?.get("sportId");
  const venueId = searchParams?.get("venueId");

  // Venue & Sport Context
  const [venue, setVenue] = useState<Venue | null>(null);
  const [sport, setSport] = useState<Sport | null>(null);

  // Booking Parameters
  const [bookingType, setBookingType] = useState<"Normal" | "Permanent">("Normal");
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  
  // Slots State
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
  const [selectedTimeSlots, setSelectedTimeSlots] = useState<TimeSlot[]>([]);
  const [permanentSlotAvailability, setPermanentSlotAvailability] = useState<Record<string, any>>({});
  const [userExistingBookings, setUserExistingBookings] = useState<Set<string>>(new Set());
  const [processingSlots, setProcessingSlots] = useState<Set<string>>(new Set());

  // Teams & Checkout State
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [step, setStep] = useState<"select-slots" | "checkout" | "confirmed">("select-slots");
  const [confirmedBookings, setConfirmedBookings] = useState<ConfirmedBooking[]>([]);

  // Phone Verification Modal State
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState(user?.phone_number || "");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneChallengeId, setPhoneChallengeId] = useState<string | null>(null);
  const [isPhoneSending, setIsPhoneSending] = useState(false);
  const [isPhoneVerifying, setIsPhoneVerifying] = useState(false);

  // General Loading & Confirming States
  const [isLoadingContext, setIsLoadingContext] = useState(true);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // References to track holds for cleanup
  const selectedTimeSlotsRef = useRef<TimeSlot[]>([]);
  selectedTimeSlotsRef.current = selectedTimeSlots;

  // 1. Fetch Venue & Sport Context
  useEffect(() => {
    if (!venueId || !sportId) {
      setErrorMsg("Missing sportId or venueId parameters.");
      setIsLoadingContext(false);
      return;
    }

    const fetchContext = async () => {
      try {
        setIsLoadingContext(true);
        // Fetch Venue
        const venueResp = await fetchWithAuth(`${baseUrl}/api/venues/${venueId}/`);
        if (!venueResp.ok) throw new Error("Failed to fetch venue details.");
        const venueData = await venueResp.json();
        setVenue(venueData);

        // Find Sport details inside venue list, or fallback fetch
        let foundSport = venueData.sports?.find((s: any) => s.id === Number(sportId));
        
        if (!foundSport) {
          const sportsResp = await fetchWithAuth(`${baseUrl}/api/venues/${venueId}/sports/`);
          if (sportsResp.ok) {
            const sportsList = await sportsResp.json();
            foundSport = sportsList.find((s: any) => s.id === Number(sportId));
          }
        }

        if (foundSport) {
          setSport(foundSport);
        } else {
          throw new Error("Selected sport not found at this venue.");
        }
      } catch (err: any) {
        console.error(err);
        setErrorMsg(err.message || "Failed to load booking details.");
      } finally {
        setIsLoadingContext(false);
      }
    };

    fetchContext();
  }, [venueId, sportId]);

  // 2. Fetch User Teams when moving to checkout step
  useEffect(() => {
    if (step === "checkout" && token) {
      const fetchTeams = async () => {
        try {
          const resp = await fetchWithAuth(`${baseUrl}/api/teams/?membership_status=approved`);
          if (resp.ok) {
            const data = await resp.json();
            const results = data.results || data;
            setTeams(results.map((t: any) => ({
              id: Number(t.id),
              name: t.name || t.team_name,
              member_count: t.member_count || t.members_count || 0
            })));
          }
        } catch (err) {
          console.error("Error fetching teams:", err);
        }
      };
      fetchTeams();
    }
  }, [step, token]);

  // 3. Normal Booking Slot Fetching
  const fetchAvailableSlots = async () => {
    if (!sportId || !venueId || !token || bookingType !== "Normal") return;
    
    setIsLoadingSlots(true);
    try {
      const dateStr = format(selectedDate, "yyyy-MM-dd");
      const resp = await fetchWithAuth(
        `${baseUrl}/api/available_slots/${sportId}/?date=${dateStr}&venue=${venueId}`
      );
      
      if (resp.ok) {
        const data = await resp.json();
        const serverSlots = data.available_slots || data.slots || data;
        
        if (Array.isArray(serverSlots)) {
          // Map and sort time slots
          const normalized = serverSlots.map((raw: any) => {
            const rawKey = raw.slot_key || `${raw.raw_start ?? raw.start?.slice(0, 5)}-${raw.raw_end ?? raw.end?.slice(0, 5)}`;
            const slotKey = String(rawKey).replace(/-24:00$/, "-00:00");
            
            // Format 12-hour values for presentation
            const format12 = (t: string) => {
              const [hStr, mStr] = t.split(":");
              let h = parseInt(hStr, 10);
              const m = mStr || "00";
              const period = h >= 12 ? "PM" : "AM";
              const h12 = h % 12 === 0 ? 12 : h % 12;
              return `${h12.toString().padStart(2, "0")}:${m} ${period}`;
            };

            const rawStart = raw.raw_start ?? raw.start?.slice(0, 5);
            const rawEnd = (raw.raw_end ?? raw.end?.slice(0, 5))?.replace(/24:00$/, "00:00");

            return {
              ...raw,
              slot_key: slotKey,
              duration: raw.duration ?? 60,
              raw_start: rawStart,
              raw_end: rawEnd,
              start: format12(rawStart),
              end: format12(rawEnd),
              available: !!raw.available,
              is_held: !!raw.is_held,
              is_past_time: !!raw.is_past_time
            };
          }).sort((a, b) => (a.raw_start < b.raw_start ? -1 : 1));
          
          setAvailableSlots(normalized);
        }
      }
    } catch (err) {
      console.error("Failed to load slots:", err);
    } finally {
      setIsLoadingSlots(false);
    }
  };

  // 4. Permanent Booking Slot Fetching
  const fetchPermanentAvailability = async () => {
    if (!sportId || !token || bookingType !== "Permanent") return;
    
    setIsLoadingSlots(true);
    try {
      // Fetch user's existing permanent bookings to block them
      const bookingsResp = await fetchWithAuth(`${baseUrl}/api/permanent-bookings/?sport_id=${sportId}`);
      if (bookingsResp.ok) {
        const data = await bookingsResp.json();
        const results = data.results || data;
        const keys = new Set<string>(results.map((b: any) => String(b.slot_key)));
        setUserExistingBookings(keys);
      }

      // Fetch union of availability hours
      const availabilityResp = await fetchWithAuth(
        `${baseUrl}/api/sports/${sportId}/permanent_availability/`,
        { method: "POST" }
      );
      if (availabilityResp.ok) {
        const data = await availabilityResp.json();
        setPermanentSlotAvailability(data || {});
      }
    } catch (err) {
      console.error("Error loading permanent availability:", err);
    } finally {
      setIsLoadingSlots(false);
    }
  };

  useEffect(() => {
    if (bookingType === "Normal") {
      fetchAvailableSlots();
    } else {
      fetchPermanentAvailability();
    }
    // Always clear selected slots when switching parameters
    setSelectedTimeSlots([]);
  }, [bookingType, selectedDate, sportId, venueId, token]);

  // Generate grid for permanent bookings based on current selected days
  const permanentSlots: TimeSlot[] = useMemo(() => {
    if (bookingType !== "Permanent") return [];
    
    const keys = Object.keys(permanentSlotAvailability).sort();
    return keys.map((key) => {
      const [rawStart, rawEnd] = key.split("-");
      const format12 = (t: string) => {
        const [hStr, mStr] = t.split(":");
        let h = parseInt(hStr, 10);
        const m = mStr || "00";
        const period = h >= 12 ? "PM" : "AM";
        const h12 = h % 12 === 0 ? 12 : h % 12;
        return `${h12.toString().padStart(2, "0")}:${m} ${period}`;
      };

      const start = format12(rawStart);
      const end = format12(rawEnd);
      
      const hasExistingBooking = userExistingBookings.has(key);
      const isSelectedByUser = selectedTimeSlots.some((s) => s.slot_key === key);
      
      if (hasExistingBooking) {
        return {
          start, end, duration: 60, raw_start: rawStart, raw_end: rawEnd, slot_key: key,
          available: false, disabled_reason: "Already booked by you", is_already_booked: true
        };
      }

      if (isSelectedByUser) {
        return {
          start, end, duration: 60, raw_start: rawStart, raw_end: rawEnd, slot_key: key,
          available: true
        };
      }

      const availability = permanentSlotAvailability[key];
      if (!availability) {
        return {
          start, end, duration: 60, raw_start: rawStart, raw_end: rawEnd, slot_key: key,
          available: false, disabled_reason: "Unavailable"
        };
      }

      const isCompletelyUnavailable = !availability.available || availability.days_remaining === 0;

      return {
        start, end, duration: 60, raw_start: rawStart, raw_end: rawEnd, slot_key: key,
        available: !isCompletelyUnavailable,
        disabled_reason: isCompletelyUnavailable 
          ? `Fully Booked (${availability.booked_count}/${availability.total_days_checked} days)` 
          : undefined,
        is_fully_booked: isCompletelyUnavailable,
        available_courts: Math.max(0, availability.max_courts - (availability.total_occupied_by_others || 0)),
        total_days: availability.total_days_checked || 0,
        days_remaining: availability.days_remaining || 0
      };
    });
  }, [bookingType, permanentSlotAvailability, userExistingBookings, selectedTimeSlots]);

  // Clean up holds on page leave / component unmount
  useEffect(() => {
    return () => {
      const slotsToRelease = selectedTimeSlotsRef.current;
      if (slotsToRelease.length > 0 && sportId) {
        console.log("Cleaning up holds on unmount...", slotsToRelease.length);
        slotsToRelease.forEach(async (slot) => {
          try {
            await fetch(`${baseUrl}/api/release_slot/`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
              },
              body: JSON.stringify({
                sport_id: Number(sportId),
                date: bookingType === "Normal" 
                  ? format(selectedDate, "yyyy-MM-dd") 
                  : format(new Date(), "yyyy-MM-dd"),
                start_time: slot.raw_start,
                end_time: slot.raw_end,
                is_permanent: bookingType === "Permanent",
                selected_days: bookingType === "Permanent" 
                  ? selectedDays.map(d => DAYS_OF_WEEK.indexOf(d)) 
                  : []
              })
            });
          } catch (e) {
            console.error("Cleanup hold error:", e);
          }
        });
      }
    };
  }, [sportId, token]);

  // 5. Handle Hold slot and select toggle
  const handleSlotToggle = async (slot: TimeSlot) => {
    if (!token) {
      router.push("/signin");
      return;
    }

    const isSelected = selectedTimeSlots.some((s) => s.slot_key === slot.slot_key);
    const dateStr = bookingType === "Normal" 
      ? format(selectedDate, "yyyy-MM-dd") 
      : format(new Date(), "yyyy-MM-dd");

    if (processingSlots.has(slot.slot_key)) return; // prevent duplicate clicks

    setProcessingSlots((prev) => new Set(prev).add(slot.slot_key));

    try {
      if (isSelected) {
        // Deselect -> Release hold
        const response = await fetch(`${baseUrl}/api/release_slot/`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            sport_id: Number(sportId),
            date: dateStr,
            start_time: slot.raw_start,
            end_time: slot.raw_end,
            is_permanent: bookingType === "Permanent",
            selected_days: bookingType === "Permanent" ? selectedDays.map(d => DAYS_OF_WEEK.indexOf(d)) : []
          })
        });

        if (response.ok) {
          setSelectedTimeSlots((prev) => prev.filter((s) => s.slot_key !== slot.slot_key));
        } else {
          alert("Failed to release slot hold.");
        }
      } else {
        // Select -> Hold slot
        if (selectedTimeSlots.length >= 4) {
          alert("You can select up to 4 slots maximum.");
          return;
        }

        if (bookingType === "Permanent" && selectedDays.length === 0) {
          alert("Please select at least one recurring day first.");
          return;
        }

        const response = await fetch(`${baseUrl}/api/hold_slot/`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            sport_id: Number(sportId),
            date: dateStr,
            start_time: slot.raw_start,
            end_time: slot.raw_end,
            is_permanent: bookingType === "Permanent",
            selected_days: bookingType === "Permanent" ? selectedDays.map(d => DAYS_OF_WEEK.indexOf(d)) : []
          })
        });

        const data = await response.json().catch(() => ({}));
        if (response.ok) {
          setSelectedTimeSlots((prev) => [...prev, slot]);
        } else {
          alert(data.error || "This slot is no longer available. Please select another slot.");
        }
      }
    } catch (err) {
      console.error("Hold/Release slot error:", err);
    } finally {
      setProcessingSlots((prev) => {
        const next = new Set(prev);
        next.delete(slot.slot_key);
        return next;
      });
    }
  };

  // 6. OTP Phone verification actions
  const handleSendPhoneOtp = async () => {
    const formattedPhone = phoneNumber.trim().startsWith("0") 
      ? phoneNumber.trim() 
      : "0" + phoneNumber.trim();
      
    if (formattedPhone.length !== 10 || !formattedPhone.startsWith("07")) {
      alert("Please enter a valid 9-digit phone number starting with 7 (e.g. 7xxxxxxxx).");
      return;
    }

    setIsPhoneSending(true);
    try {
      const response = await fetch(`${baseUrl}/api/auth/phone/send-otp/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ phone_number: formattedPhone })
      });

      const data = await response.json();
      if (response.ok) {
        setPhoneChallengeId(data.challenge_id);
        alert("Verification code sent to your phone.");
      } else {
        throw new Error(data.error || "Failed to send verification code.");
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsPhoneSending(false);
    }
  };

  const handleVerifyPhoneOtp = async () => {
    if (!phoneChallengeId) return;
    if (phoneOtp.trim().length !== 6) {
      alert("Please enter the 6-digit OTP code.");
      return;
    }

    setIsPhoneVerifying(true);
    try {
      const response = await fetch(`${baseUrl}/api/auth/phone/verify-otp/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          challenge_id: phoneChallengeId,
          otp_code: phoneOtp.trim()
        })
      });

      if (response.ok) {
        await refreshUser();
        setShowPhoneModal(false);
        setPhoneOtp("");
        setPhoneChallengeId(null);
        alert("Phone number verified successfully!");
      } else {
        const data = await response.json();
        throw new Error(data.error || "Verification failed. Please try again.");
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsPhoneVerifying(false);
    }
  };

  // 7. Place Final Booking
  const handlePlaceBooking = async () => {
    if (!token || !sport || !venue || !user) return;

    // Condition 1: Check if phone is verified
    if (!user.phone_verified_at) {
      setPhoneNumber(user.phone_number || "");
      setShowPhoneModal(true);
      return;
    }

    // Condition 2: Must have slots selected
    if (selectedTimeSlots.length === 0) {
      alert("Please select at least one time slot.");
      return;
    }

    setIsConfirming(true);
    try {
      // Step A: Convert holds to bookings
      const convertResponse = await fetch(`${baseUrl}/api/convert_holds_to_bookings/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          sport_id: sport.id,
          booking_type: bookingType,
          slots: selectedTimeSlots.map(s => ({
            start_time: s.raw_start,
            end_time: s.raw_end,
            duration: s.duration,
            price: Number(sport.price)
          })),
          selected_days: bookingType === "Permanent" ? selectedDays : []
        })
      });

      const convertResult = await convertResponse.json();
      if (!convertResponse.ok) {
        if (convertResult.unavailable_slots) {
          const names = convertResult.unavailable_slots.map((s: any) => `${s.date} at ${s.time}`).join(", ");
          throw new Error(`The following slots are no longer available: ${names}`);
        }
        throw new Error(convertResult.error || "Failed to finalize slot holds.");
      }

      // Step B: Send booking request
      const bookingDateStr = format(selectedDate, "yyyy-MM-dd");
      const endDate = addMonths(selectedDate, 1);
      const dayNumbers = selectedDays.map((d) => DAYS_OF_WEEK.indexOf(d));

      const payload = {
        game_id: sport.id,
        complex_id: venue.id,
        booking_date: bookingDateStr,
        slots: selectedTimeSlots.map(s => ({
          start_time: s.raw_start + ":00",
          end_time: s.raw_end + ":00",
          duration: s.duration,
          price: Number(sport.price)
        })),
        user_name: `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.username || "Guest",
        user_email: user.email,
        user_number: user.phone_number || "N/A",
        payment_method: "Card",
        recurring_type: bookingType === "Permanent" ? "weekly" : "none",
        recurring_end_date: bookingType === "Permanent" ? format(endDate, "yyyy-MM-dd") : null,
        recurring_days: bookingType === "Permanent" ? dayNumbers : []
      };

      const bookingResp = await fetch(`${baseUrl}/api/bookings/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const bookingResult = await bookingResp.json();
      if (!bookingResp.ok) {
        throw new Error(bookingResult.error || bookingResult.detail || "Booking failed.");
      }

      // Format response list
      let bookingsArray: any[] = [];
      if (Array.isArray(bookingResult)) {
        bookingsArray = bookingResult;
      } else if (bookingResult.bookings && Array.isArray(bookingResult.bookings)) {
        bookingsArray = bookingResult.bookings;
      } else {
        bookingsArray = [bookingResult];
      }

      const transformedBookings: ConfirmedBooking[] = bookingsArray.map((b) => ({
        id: b.id,
        qr_code: b.qr_code || `booking-${b.id}`,
        start_time: b.start_time,
        end_time: b.end_time,
        price: b.price,
        duration: b.duration,
        booking_date: b.booking_date
      }));

      // Step C: Assign Team if requested
      if (selectedTeamId) {
        for (const b of transformedBookings) {
          try {
            await fetch(`${baseUrl}/api/bookings/${b.id}/assign_team/`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
              },
              body: JSON.stringify({ team_id: selectedTeamId })
            });
            b.team = {
              id: selectedTeamId,
              name: teams.find(t => t.id === selectedTeamId)?.name || "Team"
            };
          } catch (e) {
            console.error("Assign team failed:", e);
          }
        }
      }

      setConfirmedBookings(transformedBookings);
      // Empty local selections without triggering cleanup holds since holds are confirmed now
      selectedTimeSlotsRef.current = [];
      setSelectedTimeSlots([]);
      setStep("confirmed");
    } catch (err: any) {
      alert(err.message || "An error occurred while confirming booking.");
    } finally {
      setIsConfirming(false);
    }
  };

  // 8. Calculations
  const calculatedTotal = useMemo(() => {
    const baseTotal = selectedTimeSlots.reduce((sum, slot) => {
      return sum + Number(sport?.price || 0) * (slot.duration / 60);
    }, 0);

    if (bookingType === "Permanent") {
      // Base slots * selected recurring days * 4 weeks
      return baseTotal * selectedDays.length * 4;
    }
    return baseTotal;
  }, [selectedTimeSlots, bookingType, selectedDays, sport]);

  const quickDates = useMemo(() => {
    return Array.from({ length: 10 }).map((_, idx) => addDays(new Date(), idx));
  }, []);

  const toggleDaySelection = (day: string) => {
    setSelectedDays((prev) => 
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  if (isLoadingContext) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-gray-400 animate-pulse">Setting up booking details...</p>
      </div>
    );
  }

  if (errorMsg || !sport || !venue) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center gap-4">
        <AlertTriangle className="w-16 h-16 text-yellow-500" />
        <p className="text-gray-200 text-lg font-semibold">{errorMsg || "Details not found."}</p>
        <Link href="/dashboard" className="px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg transition">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="booking-page-container max-w-6xl mx-auto px-4 py-6 pb-24 lg:pb-6 space-y-6">
      
      {/* Header Info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
        <div className="flex items-center gap-4">
          <Link href={`/venues/${venue.id}`} className="p-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-800 transition">
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div>
            <span className="text-xs text-green-400 font-bold uppercase tracking-wider">{sport.name}</span>
            <h1 className="text-xl md:text-2xl font-black text-white">{venue.name}</h1>
            <p className="text-xs text-zinc-400 flex items-center gap-1.5 mt-0.5">
              <MapPin className="w-3.5 h-3.5" />
              <span>{venue.address}</span>
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={() => setBookingType("Normal")}
            className={`px-4 py-2 text-xs font-bold rounded-xl border transition ${
              bookingType === "Normal" 
                ? "bg-green-500/20 border-green-500 text-green-400" 
                : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Single Booking
          </button>
          <button
            onClick={() => setBookingType("Permanent")}
            className={`px-4 py-2 text-xs font-bold rounded-xl border transition ${
              bookingType === "Permanent" 
                ? "bg-green-500/20 border-green-500 text-green-400" 
                : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Permanent Schedule
          </button>
        </div>
      </div>

      {step === "select-slots" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Slots Area */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* DATE SELECTION FOR NORMAL */}
            {bookingType === "Normal" ? (
              <div className="glass p-5 rounded-2xl border border-zinc-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4 text-green-500" />
                    <span>Select Date</span>
                  </h3>
                  
                  {/* Styled Date Picker Input */}
                  <div className="relative">
                    <input 
                      type="date" 
                      min={format(new Date(), "yyyy-MM-dd")}
                      value={format(selectedDate, "yyyy-MM-dd")}
                      onChange={(e) => setSelectedDate(e.target.value ? parseISO(e.target.value) : new Date())}
                      className="bg-zinc-950 text-xs font-bold text-white px-3 py-1.5 rounded-lg border border-zinc-800 focus:outline-none focus:border-green-500"
                    />
                  </div>
                </div>

                {/* Day selector slider */}
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
                  {quickDates.map((date, idx) => {
                    const isSelected = isSameDay(date, selectedDate);
                    return (
                      <button
                        key={idx}
                        onClick={() => setSelectedDate(date)}
                        className={`flex flex-col items-center justify-center min-w-[70px] py-2.5 rounded-xl border transition-all ${
                          isSelected 
                            ? "bg-green-500/20 border-green-500 text-green-400" 
                            : "bg-zinc-900/40 border-zinc-800 text-zinc-400 hover:border-zinc-800 hover:text-zinc-200"
                        }`}
                      >
                        <span className="text-[10px] uppercase font-bold tracking-wider">{format(date, "EEE")}</span>
                        <span className="text-base font-extrabold mt-0.5">{format(date, "d")}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* DAYS SELECTION FOR PERMANENT */
              <div className="glass p-5 rounded-2xl border border-zinc-800 space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4 text-green-500" />
                  <span>Choose Recurring Days (weekly for 30 days)</span>
                </h3>
                <div className="flex flex-wrap gap-2 pt-1">
                  {DAYS_OF_WEEK.map((day) => {
                    const isSelected = selectedDays.includes(day);
                    return (
                      <button
                        key={day}
                        onClick={() => toggleDaySelection(day)}
                        className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition ${
                          isSelected 
                            ? "bg-green-500/20 border-green-500 text-green-400" 
                            : "bg-zinc-900/40 border-zinc-800 text-zinc-400 hover:border-zinc-800 hover:text-zinc-200"
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SLOTS DISPLAY GRID */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-green-500" />
                  <span>Available Time Slots</span>
                </h3>
                {bookingType === "Normal" && (
                  <span className="text-zinc-500 text-[10px] uppercase font-semibold">
                    Date: {format(selectedDate, "MMMM d, yyyy")}
                  </span>
                )}
              </div>

              {isLoadingSlots ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div key={idx} className="h-16 rounded-xl border border-zinc-800 bg-zinc-900/20 animate-pulse"></div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {(bookingType === "Normal" ? availableSlots : permanentSlots).map((slot) => {
                    const isSelected = selectedTimeSlots.some((s) => s.slot_key === slot.slot_key);
                    const isProcessing = processingSlots.has(slot.slot_key);
                    const isDisabled = !slot.available;

                    return (
                      <button
                        key={slot.slot_key}
                        disabled={isDisabled || isProcessing}
                        onClick={() => handleSlotToggle(slot)}
                        className={`p-3.5 rounded-xl border flex flex-col justify-center items-center text-center transition relative group ${
                          isProcessing 
                            ? "bg-zinc-900/50 border-zinc-800 animate-pulse text-zinc-400"
                            : isSelected 
                            ? "bg-green-500/20 border-green-500 text-green-400 neon-glow-green" 
                            : isDisabled
                            ? "bg-zinc-950 border-zinc-900/60 text-zinc-600 cursor-not-allowed"
                            : "bg-zinc-900/30 border-zinc-800 hover:border-zinc-700 text-zinc-300"
                        }`}
                      >
                        <span className="text-sm font-extrabold tracking-tight">{slot.start}</span>
                        <span className="text-[10px] text-zinc-500 mt-0.5 group-hover:text-zinc-400 transition-colors">to {slot.end}</span>
                        
                        {slot.disabled_reason && (
                          <span className="absolute bottom-1 text-[7px] text-red-500 font-extrabold uppercase tracking-wide truncate max-w-[90%]">
                            {slot.disabled_reason}
                          </span>
                        )}
                        
                        {isSelected && !isProcessing && (
                          <div className="absolute top-1.5 right-1.5 p-0.5 bg-green-500 text-white rounded-full">
                            <Check className="w-2.5 h-2.5" />
                          </div>
                        )}
                      </button>
                    );
                  })}

                  {(bookingType === "Normal" ? availableSlots : permanentSlots).length === 0 && (
                    <div className="col-span-full py-10 text-center glass rounded-xl border border-zinc-800">
                      <p className="text-sm text-zinc-400">
                        {bookingType === "Permanent" && selectedDays.length === 0
                          ? "Select recurring days to view permanent slot availabilities."
                          : "No slots available for the selected dates/times."}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom spacer to prevent sticky footer from obscuring slot cards on mobile */}
            <div className="h-28 lg:hidden" />

          </div>

          {/* Sidebar checkout summary */}
          <div className="space-y-6">
            
            <div className="glass p-5 rounded-2xl border border-zinc-800 space-y-6">
              <h3 className="text-base font-extrabold text-white border-b border-zinc-800 pb-3">Booking Summary</h3>

              {selectedTimeSlots.length > 0 ? (
                <div className="space-y-4">
                  
                  {/* Selection list */}
                  <div className="space-y-2.5 max-h-[180px] overflow-y-auto pr-1">
                    {selectedTimeSlots.map((slot) => (
                      <div key={slot.slot_key} className="flex justify-between items-center bg-zinc-900/30 border border-zinc-800 p-2.5 rounded-lg">
                        <div className="text-xs">
                          <p className="font-extrabold text-white">{slot.start} - {slot.end}</p>
                          <p className="text-[10px] text-zinc-400 mt-0.5">
                            {bookingType === "Normal" 
                              ? format(selectedDate, "MMM d, yyyy") 
                              : `Weekly on: ${selectedDays.join(", ")}`}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-green-400">Rs {sport.price}</span>
                      </div>
                    ))}
                  </div>

                  {/* Calculations */}
                  <div className="border-t border-zinc-800 pt-3 space-y-2 text-xs">
                    <div className="flex justify-between text-zinc-400">
                      <span>Rate per hour</span>
                      <span>Rs {sport.price}</span>
                    </div>
                    <div className="flex justify-between text-zinc-400">
                      <span>Total slots selected</span>
                      <span>{selectedTimeSlots.length}</span>
                    </div>
                    {bookingType === "Permanent" && (
                      <div className="flex justify-between text-zinc-400">
                        <span>Recurring days selected</span>
                        <span>{selectedDays.length}</span>
                      </div>
                    )}
                    {bookingType === "Permanent" && (
                      <div className="flex justify-between text-zinc-400">
                        <span>Schedule period</span>
                        <span>4 Weeks (1 month)</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm font-black text-white border-t border-zinc-800 pt-3">
                      <span>Total Price</span>
                      <span className="text-green-500">Rs {calculatedTotal}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setStep("checkout")}
                    className="w-full py-3 bg-green-600 hover:bg-green-500 font-extrabold text-white text-sm rounded-xl transition neon-glow-green"
                  >
                    Proceed to Checkout
                  </button>
                </div>
              ) : (
                <div className="text-center py-8 text-zinc-500 text-xs">
                  Select available time slots to build your booking.
                </div>
              )}
            </div>

          {/* Mobile Sticky Booking Footer */}
          {selectedTimeSlots.length > 0 && (
            <div 
              className="fixed left-0 right-0 p-4 bg-zinc-950/95 border-t border-zinc-800 backdrop-blur-md z-45 flex items-center justify-between lg:hidden shadow-2xl"
              style={{ bottom: "calc(64px + env(safe-area-inset-bottom, 0px))" }}
            >
              <div className="space-y-0.5">
                <span className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider">{selectedTimeSlots.length} Slots Selected</span>
                <p className="text-base font-black text-green-500">Rs {calculatedTotal}</p>
              </div>
              <button
                onClick={() => setStep("checkout")}
                className="px-6 py-2.5 bg-green-600 hover:bg-green-500 text-white font-extrabold text-xs rounded-xl transition shadow-lg shadow-green-600/20"
              >
                Checkout
              </button>
            </div>
          )}

          </div>

        </div>
      )}

      {step === "checkout" && (
        <div className="max-w-xl mx-auto glass border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
          <div className="p-6 border-b border-zinc-800 flex justify-between items-center">
            <h3 className="text-base font-extrabold text-white">Finalize Reservation</h3>
            <button 
              onClick={() => setStep("select-slots")}
              className="text-xs font-bold text-gray-400 hover:text-white transition"
            >
              Change Slots
            </button>
          </div>
          
          <div className="p-6 space-y-6">
            
            {/* Verification Alert if not verified */}
            {!user?.phone_verified_at && (
              <div className="flex items-start gap-3 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
                <ShieldAlert className="w-5 h-5 text-yellow-500 mt-0.5 flex-shrink-0" />
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-yellow-500 uppercase tracking-wide">Phone Verification Required</h4>
                  <p className="text-[11px] text-zinc-400 leading-normal">
                    You must verify your phone number before making bookings. Click verify below to request a 6-digit OTP code.
                  </p>
                  <button
                    onClick={() => setShowPhoneModal(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-yellow-500 text-black font-extrabold rounded-lg text-[10px] hover:bg-yellow-400 transition"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Verify Phone Number</span>
                  </button>
                </div>
              </div>
            )}

            {/* User details preview */}
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-zinc-900/30 border border-zinc-800 p-3.5 rounded-xl space-y-1">
                <span className="text-[10px] text-zinc-500 uppercase font-semibold">Name</span>
                <p className="font-bold text-white">{user?.first_name ? `${user.first_name} ${user.last_name}` : user?.username}</p>
              </div>
              <div className="bg-zinc-900/30 border border-zinc-800 p-3.5 rounded-xl space-y-1">
                <span className="text-[10px] text-zinc-500 uppercase font-semibold">Email</span>
                <p className="font-bold text-white truncate">{user?.email}</p>
              </div>
            </div>

            {/* Team assignment picker */}
            <div className="space-y-2">
              <label className="text-xs font-extrabold text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-green-500" />
                <span>Assign to Team (Optional)</span>
              </label>
              <select
                value={selectedTeamId || ""}
                onChange={(e) => setSelectedTeamId(e.target.value ? Number(e.target.value) : null)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-green-500"
              >
                <option value="">Do not assign a team</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>{t.name} ({t.member_count} members)</option>
                ))}
              </select>
            </div>

            {/* Payment Method preview */}
            <div className="space-y-2">
              <label className="text-xs font-extrabold text-white">Payment Method</label>
              <div className="p-3.5 bg-zinc-950 border border-green-500/20 rounded-xl flex items-center justify-between text-xs">
                <span className="font-bold text-white">Direct Card Billing</span>
                <span className="text-[10px] bg-green-500/10 text-green-400 px-2 py-0.5 rounded border border-green-500/20 font-semibold uppercase">Supported</span>
              </div>
            </div>

            {/* Cost Breakdown */}
            <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-900 space-y-2.5 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Slots Price</span>
                <span>Rs {calculatedTotal}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Service Fee</span>
                <span>Rs 0</span>
              </div>
              <div className="flex justify-between text-xs font-black text-white border-t border-zinc-900 pt-2.5">
                <span>Total Amount Due</span>
                <span className="text-green-500 text-sm">Rs {calculatedTotal}</span>
              </div>
            </div>

            {/* Submit CTA */}
            <button
              onClick={handlePlaceBooking}
              disabled={isConfirming}
              className="w-full py-3.5 bg-green-600 hover:bg-green-500 disabled:opacity-50 font-extrabold text-white text-sm rounded-xl transition neon-glow-green"
            >
              {isConfirming ? "Processing Booking..." : "Confirm & Pay"}
            </button>

          </div>
        </div>
      )}

      {step === "confirmed" && (
        <div className="max-w-lg mx-auto glass border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl p-6 text-center space-y-6">
          
          <div className="flex flex-col items-center justify-center space-y-3">
            <div className="w-16 h-16 bg-green-500/20 border border-green-500/50 rounded-full flex items-center justify-center text-green-500">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-black text-white">Reservation Confirmed!</h2>
            <p className="text-xs text-zinc-400">Your slots have been successfully booked at {venue.name}.</p>
          </div>

          {/* QR Code Container */}
          <div className="bg-zinc-950 p-6 rounded-2xl border border-zinc-900 flex flex-col items-center justify-center space-y-3 max-w-[280px] mx-auto">
            <QRCodeSVG value={confirmedBookings[0]?.qr_code || "booking-confirmed"} size={160} fgColor="#22c55e" bgColor="transparent" />
            <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-extrabold">Booking QR Ticket</span>
          </div>

          {/* Details list */}
          <div className="bg-zinc-900/30 border border-zinc-800 rounded-2xl p-4 text-xs text-left space-y-3">
            <div className="flex justify-between">
              <span className="text-zinc-500">Venue</span>
              <span className="font-bold text-white">{venue.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Sport</span>
              <span className="font-bold text-white">{sport.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Date</span>
              <span className="font-bold text-white">{confirmedBookings[0]?.booking_date}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Time Slots</span>
              <div className="text-right">
                {confirmedBookings.map((b) => (
                  <p key={b.id} className="font-bold text-white">{b.start_time?.slice(0, 5)} - {b.end_time?.slice(0, 5)}</p>
                ))}
              </div>
            </div>
            {confirmedBookings[0]?.team && (
              <div className="flex justify-between border-t border-zinc-800 pt-3">
                <span className="text-zinc-500">Assigned Team</span>
                <span className="font-bold text-green-400">{confirmedBookings[0].team.name}</span>
              </div>
            )}
          </div>

          <div className="pt-2">
            <Link 
              href="/dashboard" 
              className="block w-full py-3 bg-zinc-900 hover:bg-zinc-800 text-white font-extrabold text-xs rounded-xl border border-zinc-800 transition"
            >
              Go to Dashboard
            </Link>
          </div>

        </div>
      )}

      {/* Phone verification Modal */}
      {showPhoneModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-sm glass border border-zinc-800 rounded-2xl p-6 relative space-y-4 shadow-2xl">
            
            <button 
              onClick={() => setShowPhoneModal(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-white flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-green-500" />
                <span>Verify Your Phone</span>
              </h3>
              <p className="text-[10px] text-zinc-400">Enter your mobile number to receive a 6-digit OTP code.</p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] text-zinc-500 uppercase font-semibold">Mobile Number</label>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    placeholder="7xxxxxxxx"
                    value={phoneNumber}
                    disabled={!!phoneChallengeId}
                    onChange={(e) => setPhoneNumber(e.target.value.replace(/[^0-9]/g, ""))}
                    className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-green-500 disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={handleSendPhoneOtp}
                    disabled={isPhoneSending || !!phoneChallengeId}
                    className="px-4 py-2 bg-green-600 hover:bg-green-500 disabled:opacity-50 font-bold text-white rounded-xl text-xs transition whitespace-nowrap"
                  >
                    {isPhoneSending ? "Sending..." : "Send OTP"}
                  </button>
                </div>
              </div>

              {phoneChallengeId && (
                <div className="space-y-1 animate-fadeIn">
                  <label className="text-[10px] text-zinc-500 uppercase font-semibold">Enter 6-Digit OTP</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="123456"
                      value={phoneOtp}
                      onChange={(e) => setPhoneOtp(e.target.value.replace(/[^0-9]/g, ""))}
                      className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-center tracking-widest text-sm text-white focus:outline-none focus:border-green-500"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyPhoneOtp}
                      disabled={isPhoneVerifying}
                      className="px-4 py-2 bg-green-600 hover:bg-green-500 disabled:opacity-50 font-bold text-white rounded-xl text-xs transition whitespace-nowrap"
                    >
                      {isPhoneVerifying ? "Verifying..." : "Verify OTP"}
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
