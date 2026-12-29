"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  BookCheck,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Compass,
  Dumbbell,
  Flag,
  Flame,
  Heart,
  IdCard,
  LayoutDashboard,
  Medal,
  MapPin,
  MapPinned,
  Megaphone,
  Menu,
  Package,
  Swords,
  ShoppingBag,
  Search,
  Settings,
  Sparkles,
  Star,
  Target,
  Trophy,
  UserRound,
  Users,
  Waves,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import Navbar from "@/components/Navbar";
import { useVenueGeolocation } from "@/components/venues/useVenueGeolocation";
import {
  getMyBookings,
  mapBookingHistoryItem,
  type BookingApiRecord,
  type BookingHistoryItem,
} from "@/lib/sportynix-bookings";
import {
  discoverVenues,
  toAbsoluteSportynixUrl,
  type VenueSummary,
} from "@/lib/sportynix-venues";

type NavItem = {
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  id: string;
  label: string;
  tone: string;
};

type SportTab = {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  id: string;
  isPopular?: boolean;
  label: string;
};

type DashboardVenueCard = {
  href: string;
  id: string;
  imageUrl: string | null;
  location: string;
  name: string;
  rating: string | null;
  sports: Array<{
    name: string;
    price: string | null;
  }>;
};

function FootballIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c3 3 4.5 6 4.5 9s-1.5 6-4.5 9" />
      <path d="M12 3c-3 3-4.5 6-4.5 9s1.5 6 4.5 9" />
    </svg>
  );
}

function CricketIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M4 20l3-3" strokeLinecap="round" />
      <path d="M7 17 17 7l3 3-10 10Z" strokeLinejoin="round" />
      <path d="m17 7 1-1c1-1 2.5-.5 3 .5s.5 2-.5 3l-1 1" strokeLinecap="round" />
    </svg>
  );
}

function BadmintonIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <ellipse cx="12" cy="6" rx="4" ry="3" />
      <path d="M8 7l4 14 4-14" strokeLinejoin="round" />
      <path d="M9 11h6M10 15h4" strokeLinecap="round" />
    </svg>
  );
}

const primaryNavItems: NavItem[] = [
  {
    id: "home",
    label: "Dashboard",
    href: "#shell-home",
    description: "Overview, bookings, venues, and live workspace status.",
    icon: LayoutDashboard,
    tone: "from-[var(--brand-primary)]/22 via-[var(--brand-primary)]/8 to-transparent",
  },
  {
    id: "free-slots",
    label: "Book a court",
    href: "#shell-venues",
    description: "Browse nearby venue availability and booking-ready discovery.",
    icon: BookCheck,
    tone: "from-sky-500/18 via-sky-500/6 to-transparent",
  },
  {
    id: "compete",
    label: "Challenge",
    href: "#shell-compete",
    description: "League, tournament, and challenge entrypoints adapted for web.",
    icon: Swords,
    tone: "from-amber-400/16 via-amber-400/4 to-transparent",
  },
  {
    id: "shop",
    label: "Shop",
    href: "#shell-shop",
    description: "Open the featured offers lane for gear and equipment.",
    icon: ShoppingBag,
    tone: "from-cyan-400/18 via-cyan-400/4 to-transparent",
  },
  {
    id: "matches",
    label: "Matches & scoring",
    href: "/matches",
    description: "Start a match and score it ball by ball.",
    icon: Target,
    tone: "from-teal-400/18 via-teal-400/4 to-transparent",
  },
  {
    id: "tournaments",
    label: "Tournaments",
    href: "/tournaments",
    description: "See tournaments, apply with a team and score matches.",
    icon: Trophy,
    tone: "from-teal-400/18 via-teal-400/4 to-transparent",
  },
  {
    id: "teams",
    label: "Teams",
    href: "/teams",
    description: "Join a team, or manage your players.",
    icon: Users,
    tone: "from-teal-400/18 via-teal-400/4 to-transparent",
  },
  {
    id: "board-id",
    label: "Cricket Board ID",
    href: "/player-id",
    description: "Add your NIC or Board ID and see your ID card.",
    icon: IdCard,
    tone: "from-teal-400/18 via-teal-400/4 to-transparent",
  },
  {
    id: "notifications",
    label: "Notifications",
    href: "/notifications",
    description: "See your notifications.",
    icon: Bell,
    tone: "from-teal-400/18 via-teal-400/4 to-transparent",
  },
];

const profileNavItems: NavItem[] = [
  {
    id: "profile",
    label: "Profile",
    href: "#shell-profile",
    description: "Edit profile, settings, and player-facing account surfaces.",
    icon: UserRound,
    tone: "from-violet-400/16 via-violet-400/4 to-transparent",
  },
  {
    id: "promos",
    label: "Promos & Points",
    href: "#shell-profile",
    description: "Rewards, favourites, promos, and support-related tools.",
    icon: Heart,
    tone: "from-rose-400/16 via-rose-400/4 to-transparent",
  },
  {
    id: "safety",
    label: "Safety Controls",
    href: "#shell-profile",
    description: "Blocked users, reported users, and visibility controls.",
    icon: Flag,
    tone: "from-orange-400/16 via-orange-400/4 to-transparent",
  },
];

const sportTabs: SportTab[] = [
  {
    id: "popular",
    label: "Popular",
    href: "#shell-home",
    icon: Flame,
    isPopular: true,
  },
  {
    id: "football",
    label: "Football",
    href: "#shell-venues",
    icon: FootballIcon,
  },
  {
    id: "cricket",
    label: "Cricket",
    href: "#shell-shop",
    icon: CricketIcon,
  },
  {
    id: "badminton",
    label: "Badminton",
    href: "#shell-compete",
    icon: BadmintonIcon,
  },
  {
    id: "swimming",
    label: "Swimming Pool",
    href: "#shell-venues",
    icon: Waves,
  },
];

const shellFeatureCards = [
  {
    title: "Search",
    description: "Global search across venues, history, and competition surfaces.",
    icon: Search,
    href: "#shell-search",
    accentClass: "accent-info",
  },
  {
    title: "Tournaments",
    description: "The dashboard shell now reserves a dedicated desktop surface for tournament workflows.",
    icon: Trophy,
    href: "#shell-compete",
    accentClass: "accent-warning",
  },
  {
    title: "Announcements",
    description: "A top-level communication lane for notices, banners, and future content cards.",
    icon: Megaphone,
    href: "#shell-alerts",
    accentClass: "accent-coral",
  },
  {
    title: "Profile Stack",
    description: "Profile, team, favourites, settings, and support tools grouped for desktop use.",
    icon: Settings,
    href: "#shell-profile",
    accentClass: "accent-violet",
  },
];

const offerCards = [
  {
    id: "offer-racket",
    category: "Cricket",
    categoryClass: "bg-orange-500/16 text-orange-300",
    code: "SPX-SHOP1",
    details: ["Carbon frame racket", "LKR 18,500"],
    glowClass: "from-orange-500/20 via-amber-400/8 to-transparent",
    iconBgClass: "bg-orange-500/12",
    title: "Pro Smash Racket",
  },
  {
    id: "offer-badminton",
    category: "Badminton",
    categoryClass: "bg-sky-500/16 text-sky-300",
    code: "SPX-SHOP2",
    details: ["Match shuttle pack", "LKR 9,400"],
    glowClass: "from-sky-500/20 via-cyan-400/8 to-transparent",
    iconBgClass: "bg-sky-500/12",
    title: "Club Flight Kit",
  },
  {
    id: "offer-boots",
    category: "Football",
    categoryClass: "bg-emerald-500/16 text-emerald-300",
    code: "SPX-SHOP3",
    details: ["Turf grip boots", "LKR 14,800"],
    glowClass: "from-emerald-500/20 via-lime-400/8 to-transparent",
    iconBgClass: "bg-emerald-500/12",
    title: "Arena Grip Boots",
  },
  {
    id: "offer-tennis",
    category: "Tennis",
    categoryClass: "bg-violet-500/16 text-violet-300",
    code: "SPX-SHOP4",
    details: ["Clay court strings", "LKR 12,200"],
    glowClass: "from-violet-500/20 via-indigo-400/8 to-transparent",
    iconBgClass: "bg-violet-500/12",
    title: "Ace Spin Strings",
  },
] as const;

const fallbackVenueCards: DashboardVenueCard[] = [
  {
    id: "fallback-1",
    href: "/complexes",
    imageUrl: "/images/Sports.PNG",
    name: "Sportynix sport's complex",
    location: "Warana Rd, Kalagedihena, Gampaha",
    rating: "5",
    sports: [
      { name: "Cricket", price: "Rs. 400.00" },
      { name: "Badminton", price: "Rs. 2500.00" },
      { name: "Football", price: "Rs. 2000.00" },
    ],
  },
  {
    id: "fallback-2",
    href: "/complexes",
    imageUrl: "/images/Booking.PNG",
    name: "Sportynix indoor arena",
    location: "Negombo Rd, Ja-Ela",
    rating: "4.8",
    sports: [
      { name: "Football", price: "Rs. 1800.00" },
      { name: "Swimming", price: "Rs. 1500.00" },
      { name: "Cricket", price: "Rs. 2200.00" },
    ],
  },
  {
    id: "fallback-3",
    href: "/complexes",
    imageUrl: "/images/BookingSlot.PNG",
    name: "Elite play complex",
    location: "Kandy Rd, Kadawatha",
    rating: "4.9",
    sports: [
      { name: "Badminton", price: "Rs. 900.00" },
      { name: "Tennis", price: "Rs. 1900.00" },
      { name: "Football", price: "Rs. 2300.00" },
    ],
  },
  {
    id: "fallback-4",
    href: "/complexes",
    imageUrl: "/images/Dashboard.PNG",
    name: "Green turf sports hub",
    location: "Colombo Rd, Nittambuwa",
    rating: "4.7",
    sports: [
      { name: "Cricket", price: "Rs. 1200.00" },
      { name: "Swimming", price: "Rs. 1700.00" },
      { name: "Badminton", price: "Rs. 800.00" },
    ],
  },
];

function getVenueImage(venue: VenueSummary) {
  return (
    toAbsoluteSportynixUrl(venue.image_url) ||
    toAbsoluteSportynixUrl(venue.gallery_images?.[0]?.image_url) ||
    toAbsoluteSportynixUrl(venue.sports?.find((sport) => sport.image)?.image) ||
    null
  );
}

function getVenueLocation(venue: VenueSummary) {
  return [venue.city_name || venue.city, venue.district_name || venue.district]
    .filter(Boolean)
    .join(", ") || venue.address || "Sri Lanka";
}

function formatVenuePrice(venue: VenueSummary) {
  const price = venue.sports?.find((sport) => sport.price)?.price;
  const numericPrice = typeof price === "string" ? Number(price) : price;
  if (typeof numericPrice !== "number" || Number.isNaN(numericPrice)) {
    return "Price on request";
  }

  return `LKR ${numericPrice.toLocaleString("en-LK")}`;
}

function formatVenueTagPrice(price?: number | string | null) {
  if (price === null || price === undefined || price === "") {
    return null;
  }

  const numericPrice = typeof price === "string" ? Number(price) : price;
  if (typeof numericPrice === "number" && !Number.isNaN(numericPrice)) {
    return `Rs. ${numericPrice.toFixed(2)}`;
  }

  return String(price);
}

function getSportPillClass(index: number) {
  if (index === 0) {
    return "border-[#726b79] bg-[#2f2a34] text-white/92";
  }

  if (index === 1) {
    return "border-[var(--brand-primary)]/35 bg-[var(--brand-primary)]/12 text-white/92";
  }

  return "border-[#5a5f71] bg-[#23283a] text-white/92";
}

function formatBookingTime(booking: BookingHistoryItem) {
  return booking.time || `${booking.startTime} - ${booking.endTime}`;
}

export default function DashboardClient() {
  const router = useRouter();
  const { user, accessToken, isReady, isAuthenticated, signOut } = useAuth();
  const {
    coordinates,
    errorMessage: locationError,
    status,
  } = useVenueGeolocation(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [dashboardQuery, setDashboardQuery] = useState("");
  const [featuredVenues, setFeaturedVenues] = useState<VenueSummary[]>([]);
  const [offerIndex, setOfferIndex] = useState<number>(offerCards.length);
  const [offersPerView, setOffersPerView] = useState(3);
  const [offerViewportWidth, setOfferViewportWidth] = useState(0);
  const [isOfferTrackTransitionEnabled, setIsOfferTrackTransitionEnabled] = useState(true);
  const [upcomingBookings, setUpcomingBookings] = useState<BookingHistoryItem[]>([]);
  const [isLoadingVenues, setIsLoadingVenues] = useState(true);
  const [isLoadingBookings, setIsLoadingBookings] = useState(true);
  const [venueError, setVenueError] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const offerTimerRef = useRef<number | null>(null);
  const offerViewportRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isReady && !isAuthenticated) {
      router.replace("/auth?next=%2Fdashboard");
    }
  }, [isAuthenticated, isReady, router]);

  const resetOfferAutoplay = useCallback(() => {
    if (offerTimerRef.current) {
      window.clearTimeout(offerTimerRef.current);
    }

    offerTimerRef.current = window.setTimeout(() => {
      setIsOfferTrackTransitionEnabled(true);
      setOfferIndex((current) => current + 1);
    }, 3000);
  }, []);

  useEffect(() => {
    resetOfferAutoplay();
    return () => {
      if (offerTimerRef.current) {
        window.clearTimeout(offerTimerRef.current);
      }
    };
  }, [offerIndex, resetOfferAutoplay]);

  useEffect(() => {
    const syncOfferLayout = () => {
      const width = window.innerWidth >= 1280 ? 3 : window.innerWidth >= 768 ? 2 : 1;
      setOffersPerView(width);
    };

    syncOfferLayout();
    window.addEventListener("resize", syncOfferLayout);

    return () => window.removeEventListener("resize", syncOfferLayout);
  }, []);

  useEffect(() => {
    const viewport = offerViewportRef.current;
    if (!viewport) {
      return;
    }

    const updateWidth = () => setOfferViewportWidth(viewport.getBoundingClientRect().width);
    updateWidth();

    const observer = new ResizeObserver(() => {
      updateWidth();
    });
    observer.observe(viewport);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setIsOfferTrackTransitionEnabled(false);
    setOfferIndex(offerCards.length);
    const frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setIsOfferTrackTransitionEnabled(true));
    });

    return () => window.cancelAnimationFrame(frame);
  }, [offersPerView]);

  useEffect(() => {
    if (!accessToken || !isAuthenticated) {
      return;
    }

    let ignore = false;

    const loadWorkspaceData = async () => {
      setIsLoadingVenues(true);
      setIsLoadingBookings(true);
      setVenueError(null);
      setBookingError(null);

      try {
        const [venuesPayload, bookingsPayload] = await Promise.all([
          discoverVenues({
            accessToken,
            featured: true,
            lat: coordinates?.lat ?? null,
            lng: coordinates?.lng ?? null,
            limit: 8,
            page: 1,
            perPage: 8,
            radiusKm: 30,
            venueCategory: "indoor",
          }),
          getMyBookings(accessToken, {
            bookingType: "normal",
            status: "upcoming",
            page: 1,
            pageSize: 4,
          }),
        ]);

        if (ignore) {
          return;
        }

        const normalizedBookings = Array.isArray(bookingsPayload)
          ? bookingsPayload
          : bookingsPayload.results ?? [];

        setFeaturedVenues(venuesPayload.results ?? []);
        setUpcomingBookings(
          normalizedBookings
            .map((record) => mapBookingHistoryItem(record as BookingApiRecord))
            .slice(0, 4),
        );
      } catch (error) {
        if (ignore) {
          return;
        }

        const message =
          error instanceof Error
            ? error.message
            : "Unable to load dashboard data right now.";
        setVenueError(message);
        setBookingError(message);
      } finally {
        if (!ignore) {
          setIsLoadingVenues(false);
          setIsLoadingBookings(false);
        }
      }
    };

    void loadWorkspaceData();

    return () => {
      ignore = true;
    };
  }, [accessToken, coordinates?.lat, coordinates?.lng, isAuthenticated]);

  const profile = user as (typeof user & {
    email_verified_at?: string | null;
    phone_verified_at?: string | null;
  }) | null;

  const isEmailVerified = Boolean(
    profile?.email_verified_at || user?.is_email_verified,
  );
  const isPhoneVerified = Boolean(
    profile?.phone_verified_at || user?.must_verify_phone === false,
  );
  const locationLabel =
    status === "granted"
      ? "Nearby venues enabled"
      : status === "requesting"
        ? "Checking your location"
        : "Location not selected";
  const userDisplayName =
    user?.full_name || user?.first_name || user?.username || "Sportynix User";
  const userEmail = user?.email || "Authenticated account";

  const filteredEntryPoints = useMemo(() => {
    const query = dashboardQuery.trim().toLowerCase();
    const items = [...primaryNavItems, ...profileNavItems];
    if (!query) {
      return items;
    }

    return items.filter((item) => {
      const haystack = `${item.label} ${item.description}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [dashboardQuery]);

  const carouselOffers = useMemo(
    () => [...offerCards, ...offerCards, ...offerCards],
    [],
  );

  const dashboardVenueCards = useMemo<DashboardVenueCard[]>(() => {
    const mappedVenues = featuredVenues.slice(0, 4).map((venue) => ({
      id: String(venue.id),
      href: `/complexes/${venue.id}`,
      imageUrl: getVenueImage(venue),
      location: getVenueLocation(venue),
      name: venue.name,
      rating: venue.rating ? String(venue.rating) : null,
      sports:
        venue.sports?.slice(0, 3).map((sport) => ({
          name: sport.name,
          price: formatVenueTagPrice(sport.price),
        })) ?? [],
    }));

    if (mappedVenues.length >= 4) {
      return mappedVenues;
    }

    return [
      ...mappedVenues,
      ...fallbackVenueCards.slice(0, 4 - mappedVenues.length),
    ];
  }, [featuredVenues]);

  const offerGap = offersPerView >= 3 ? 24 : 20;
  const offerPeek = offersPerView >= 3 ? 48 : offersPerView === 2 ? 28 : 0;
  const offerCardWidth = useMemo(() => {
    if (!offerViewportWidth) {
      if (offersPerView >= 3) {
        return 360;
      }
      if (offersPerView === 2) {
        return 320;
      }
      return 280;
    }
    return Math.max(
      220,
      (offerViewportWidth - (offerGap * Math.max(offersPerView - 1, 0)) - (offerPeek * 2)) / offersPerView,
    );
  }, [offerGap, offerPeek, offerViewportWidth, offersPerView]);
  const offerTranslateX = offerCardWidth
    ? offerPeek - (offerIndex * (offerCardWidth + offerGap))
    : 0;

  const handleOfferNavigation = useCallback((direction: "next" | "prev") => {
    setIsOfferTrackTransitionEnabled(true);
    setOfferIndex((current) => current + (direction === "next" ? 1 : -1));
  }, []);

  const handleOfferTrackTransitionEnd = useCallback(() => {
    if (offerIndex >= offerCards.length * 2) {
      setIsOfferTrackTransitionEnabled(false);
      setOfferIndex(offerCards.length);
    } else if (offerIndex < offerCards.length) {
      setIsOfferTrackTransitionEnabled(false);
      setOfferIndex((offerCards.length * 2) - 1);
    }
  }, [offerIndex]);

  if (!isReady || !isAuthenticated || !accessToken) {
    return null;
  }

  return (
    <div className="min-h-screen theme-surface-1 theme-text-primary">
      <Navbar />
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,rgba(20,165,99,0.18),transparent_24%),radial-gradient(circle_at_bottom_right,rgba(14,165,233,0.14),transparent_28%),linear-gradient(180deg,color-mix(in_srgb,var(--surface-1)_92%,transparent),var(--surface-0))]" />

      {isMobileMenuOpen ? (
        <button
          type="button"
          aria-label="Close app navigation"
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      ) : null}

      <aside
        className={`fixed bottom-0 left-0 top-16 z-40 flex w-[18rem] flex-col bg-[color-mix(in_srgb,var(--surface-0)_92%,transparent)] px-4 py-5 backdrop-blur-xl transition-transform duration-300 lg:top-[4.5rem] lg:translate-x-0 ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex justify-end px-2 lg:hidden">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(false)}
            className="rounded-2xl border theme-border bg-white/5 p-2.5 text-[var(--text-secondary)] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex flex-1 flex-col justify-between gap-3 lg:mt-1">
          <a
            href="#shell-profile"
            onClick={() => setIsMobileMenuOpen(false)}
            className="app-nav-item app-focus-ring block rounded-[1.6rem] border theme-border bg-[linear-gradient(135deg,color-mix(in_srgb,var(--surface-2)_92%,transparent),color-mix(in_srgb,var(--surface-0)_88%,transparent))] p-4"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-primary)]/14 text-[var(--brand-primary)]">
                <UserRound className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="mt-2 truncate text-sm font-semibold theme-text-primary">
                  {userDisplayName}
                </p>
                <p className="truncate text-xs theme-text-muted">
                  {userEmail}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-[1rem] border theme-border bg-white/5 px-3 py-2 text-xs">
              <span className="theme-text-muted">Points</span>
              <span className="font-semibold theme-text-primary">
                {String(user?.points ?? 0)}
              </span>
            </div>
          </a>

          <nav className="space-y-0.5">
            {primaryNavItems.map((item) => (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setIsMobileMenuOpen(false)}
                data-active={item.id === "home"}
                className="app-nav-item app-focus-ring group flex items-center gap-3 rounded-[1rem] border border-transparent px-3 py-2"
              >
                <div className="flex h-9 w-9 items-center justify-center text-[var(--brand-primary)]">
                  <item.icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold theme-text-primary">
                    {item.label}
                  </p>
                </div>
              </a>
            ))}
          </nav>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => void signOut()}
              className="app-focus-ring inline-flex w-full items-center justify-center rounded-full bg-[#FF0909] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#d90707]"
              aria-label="Sign out"
            >
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <div
        className="relative z-10 min-h-screen pt-20 transition-[padding] duration-300 lg:pl-[18rem] lg:pt-24"
      >
        <main className="px-4 py-4 sm:px-6 xl:px-8 xl:py-6">
          <div className="mb-4 lg:hidden">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="app-icon-button app-focus-ring inline-flex rounded-2xl border theme-border bg-white/5 p-2.5 text-[var(--text-secondary)]"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
          <section id="shell-home" className="mb-6">
            <nav aria-label="Play" className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
              {primaryNavItems.filter((item) => item.href.startsWith("/") && item.id !== "notifications").map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className="app-focus-ring flex min-h-[64px] items-center gap-3 rounded-2xl border theme-border bg-white/5 px-4 py-3 text-sm font-semibold theme-text-primary"
                >
                  <item.icon className="h-5 w-5 shrink-0 text-[var(--brand-primary)]" />
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="mb-6">
              <div className="mb-5 flex justify-end">
                <div className="relative inline-flex items-center gap-2 rounded-full border border-[#ff0909]/35 bg-[#ff0909]/12 px-4 py-1.5 text-sm font-semibold uppercase tracking-[0.16em] text-[#ff8b8b]">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff0909] opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#ff0909]" />
                  </span>
                  Live
                </div>
              </div>

              <div className="min-w-0 overflow-x-auto pb-2">
                <div className="inline-flex min-w-max gap-3">
                  {sportTabs.map((tab) => (
                    <a
                      key={tab.id}
                      href={tab.href}
                      className={`app-focus-ring inline-flex shrink-0 items-center gap-2.5 rounded-full border px-4 py-3 text-sm font-semibold transition-all ${
                        tab.isPopular
                          ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[#04130a] shadow-[0_12px_30px_rgba(20,165,99,0.24)]"
                          : "border-white/10 bg-white/[0.06] text-white/88 hover:border-white/20 hover:bg-white/[0.1]"
                      }`}
                    >
                      <tab.icon className="h-4 w-4 shrink-0" />
                      <span>{tab.label}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            <div id="shell-shop" className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-3xl font-semibold tracking-tight theme-text-primary">
                  Featured offers
                </h2>
                <p className="mt-2 text-sm theme-text-secondary">
                  Hand-picked gear deals for players and teams.
                </p>
              </div>
              <div className="flex flex-col items-end gap-3">
                <Link
                  href="#shell-profile"
                  className="inline-flex items-center gap-2 text-lg font-semibold text-violet-400 transition-colors hover:text-violet-300"
                >
                  View all offers
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </div>
            </div>

            <div className="relative mt-6">
              <button
                type="button"
                onClick={() => handleOfferNavigation("prev")}
                className="absolute left-3 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border theme-border bg-[color-mix(in_srgb,var(--surface-0)_92%,transparent)] text-white/80 shadow-[0_12px_28px_rgba(2,6,23,0.45)] transition hover:text-white md:inline-flex"
                aria-label="Previous offer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => handleOfferNavigation("next")}
                className="absolute right-3 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border theme-border bg-[color-mix(in_srgb,var(--surface-0)_92%,transparent)] text-white/80 shadow-[0_12px_28px_rgba(2,6,23,0.45)] transition hover:text-white md:inline-flex"
                aria-label="Next offer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              <div ref={offerViewportRef} className="overflow-hidden">
                <motion.div
                  className="flex gap-5 xl:gap-6"
                  animate={{ x: offerTranslateX }}
                  transition={isOfferTrackTransitionEnabled ? { duration: 0.55, ease: "easeInOut" } : { duration: 0 }}
                  onAnimationComplete={handleOfferTrackTransitionEnd}
                >
                  {carouselOffers.map((offer, index) => (
                    <article
                      key={`${offer.id}-${index}`}
                      data-offer-card="true"
                      style={{ width: `${offerCardWidth}px` }}
                      className="group relative min-h-[11.25rem] shrink-0 overflow-hidden rounded-[1.4rem] border theme-border bg-[linear-gradient(180deg,#162036,#12192a)] px-5 py-5 md:px-5 md:py-5"
                    >
                      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${offer.glowClass}`} />
                      <div className="pointer-events-none absolute bottom-0 right-[26%] top-0 w-px border-r border-dashed border-white/14" />
                      <div className="pointer-events-none absolute -top-3 right-[calc(26%-12px)] h-6 w-6 rounded-full bg-[var(--surface-1)]" />
                      <div className="pointer-events-none absolute -bottom-3 right-[calc(26%-12px)] h-6 w-6 rounded-full bg-[var(--surface-1)]" />

                      <div className="relative flex h-full items-center justify-between gap-4 overflow-hidden">
                        <div className="min-w-0 flex-1 overflow-hidden">
                          <span className={`inline-flex max-w-full rounded-full px-3 py-1.5 text-sm font-semibold ${offer.categoryClass}`}>
                            <span className="truncate">{offer.category}</span>
                          </span>

                          <div className="mt-5 min-w-0">
                            <h3 className="overflow-hidden text-ellipsis text-[1.15rem] font-semibold leading-tight theme-text-primary md:text-[1.2rem]">
                              {offer.title}
                            </h3>
                            <div className="mt-3 space-y-1.5 text-sm leading-5 theme-text-secondary md:text-[0.95rem]">
                              <p className="flex items-center gap-2 overflow-hidden">
                                <ShoppingBag className="h-4 w-4 shrink-0 text-violet-300" />
                                <span className="overflow-hidden text-ellipsis whitespace-nowrap">
                                  {offer.details[0]}
                                </span>
                              </p>
                              <p className="flex items-center gap-2 overflow-hidden">
                                <Package className="h-4 w-4 shrink-0 text-sky-300" />
                                <span className="overflow-hidden text-ellipsis whitespace-nowrap">
                                  {offer.details[1]}
                                </span>
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="relative flex w-[24%] min-w-[5.25rem] max-w-[6rem] flex-col items-center justify-center gap-3 self-stretch py-2">
                          <div className={`flex h-14 w-14 items-center justify-center rounded-[1.1rem] ${offer.iconBgClass}`}>
                            <Dumbbell className="h-6 w-6 text-white/90" />
                          </div>
                          <span className="max-w-full overflow-hidden text-ellipsis text-center text-sm font-semibold tracking-[0.14em] text-white/55">
                            {offer.code}
                          </span>
                        </div>
                      </div>
                    </article>
                  ))}
                </motion.div>
              </div>
            </div>
          </section>

          <section
            id="shell-venues"
            className="mb-6 rounded-[1.05rem] border theme-border bg-[color-mix(in_srgb,var(--surface-0)_90%,transparent)] p-6 shadow-[0_24px_72px_var(--card-shadow)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--brand-primary)]">
                  Nearby Venues
                </p>
                <h2 className="mt-2 text-2xl font-semibold">
                  Explore nearby indoor venues and jump straight into booking.
                </h2>
              </div>
              <Link
                href="/complexes"
                className="inline-flex items-center gap-2 text-lg font-semibold text-violet-400 transition-colors hover:text-violet-300"
              >
                Open complexes
                <ArrowRight className="h-5 w-5" />
              </Link>
            </div>

            {venueError ? (
              <div className="mt-6 rounded-[1rem] border border-rose-500/20 bg-rose-500/10 px-4 py-4 text-sm text-rose-200">
                {venueError}
              </div>
            ) : isLoadingVenues ? (
              <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {[0, 1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-64 animate-pulse rounded-[1rem] border theme-border bg-white/5"
                  />
                ))}
              </div>
            ) : (
              <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {dashboardVenueCards.map((venueCard) => {
                  return (
                    <Link
                      key={venueCard.id}
                      href={venueCard.href}
                      className="app-card-interactive app-focus-ring overflow-hidden rounded-[1.4rem] border border-white/10 bg-[#232126] p-2 shadow-[0_20px_48px_rgba(2,6,23,0.42)]"
                    >
                      <div className="relative h-36 overflow-hidden rounded-[1rem] bg-[radial-gradient(circle_at_top,rgba(34,168,86,0.2),transparent_55%),#111827]">
                        {venueCard.imageUrl ? (
                          <img
                            src={venueCard.imageUrl}
                            alt={venueCard.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-sm theme-text-muted">
                            No venue image
                          </div>
                        )}

                        <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold text-white">
                          <Star className="h-3.5 w-3.5 fill-white text-white" />
                          <span>{venueCard.rating || "5"}</span>
                        </div>
                      </div>

                      <div className="p-3">
                        <h3 className="line-clamp-2 text-[1.05rem] font-semibold text-white">
                          {venueCard.name}
                        </h3>

                        <p className="mt-1.5 flex items-start gap-1.5 text-sm text-white/72">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-white/68" />
                          <span className="line-clamp-2">{venueCard.location}</span>
                        </p>

                        <div className="mt-4 flex flex-wrap gap-2">
                          {venueCard.sports.slice(0, 3).map((sport, index) => (
                            <span
                              key={`${venueCard.id}-${sport.name}-${index}`}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${getSportPillClass(index)}`}
                            >
                              <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
                              <span className="whitespace-nowrap">
                                {sport.price ?? sport.name}
                              </span>
                            </span>
                          ))}
                        </div>

                        <div className="mt-4">
                          <span className="inline-flex w-full items-center justify-center gap-2 rounded-[0.8rem] bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-semibold text-[#04130a]">
                            Book Now
                            <ArrowRight className="h-4 w-4" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section
            id="shell-home"
            className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(20rem,0.95fr)]"
          >
            <div className="overflow-hidden rounded-[1.15rem] border theme-border bg-[linear-gradient(135deg,color-mix(in_srgb,var(--surface-2)_92%,transparent),color-mix(in_srgb,var(--surface-0)_92%,transparent))] p-6 shadow-[0_26px_80px_var(--card-shadow)] sm:p-8">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border accent-success px-4 py-1.5 text-sm font-semibold">
                  <Sparkles className="h-4 w-4" />
                  Desktop App Shell
                </span>
                <span className="rounded-full border theme-border bg-white/5 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.24em] theme-text-muted">
                  Authenticated workspace
                </span>
              </div>

              <h1 className="mt-6 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
                Welcome back{user?.first_name ? `, ${user.first_name}` : ""}.
                {" "}Your Sportynix workspace now starts here.
              </h1>
              <p className="mt-5 max-w-3xl text-base leading-7 theme-text-secondary sm:text-lg">
                Your Sportynix workspace brings bookings, nearby venues, competitions, and account activity together in one place. So you can quickly find, book, and play.
              </p>

              <div className="mt-8 grid gap-4 md:grid-cols-3">
                {[
                  {
                    label: "Account",
                    value: user?.username || user?.email || "Connected",
                    hint: "Primary profile identity",
                    accentClass: "accent-info",
                  },
                  {
                    label: "Points",
                    value: String(user?.points ?? 0),
                    hint: "Rewards carried from your account",
                    accentClass: "accent-warning",
                  },
                  {
                    label: "Verification",
                    value:
                      isEmailVerified && isPhoneVerified
                        ? "Ready"
                        : "Needs review",
                    hint:
                      isEmailVerified && isPhoneVerified
                        ? "Email and phone look good"
                        : "Complete account verification steps",
                    accentClass:
                      isEmailVerified && isPhoneVerified
                        ? "accent-success"
                        : "accent-coral",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-[0.9rem] border theme-border bg-white/5 p-4"
                  >
                    <p className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] ${item.accentClass}`}>
                      {item.label}
                    </p>
                    <p className="mt-3 text-lg font-semibold theme-text-primary">
                      {item.value}
                    </p>
                    <p className="mt-2 text-sm theme-text-secondary">
                      {item.hint}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
              <div className="rounded-[1.05rem] border theme-border bg-[color-mix(in_srgb,var(--surface-0)_92%,transparent)] p-5 shadow-[0_24px_72px_var(--card-shadow)]">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-primary)]/12 text-[var(--brand-primary)]">
                    <Compass className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--brand-primary)]">
                      Location
                    </p>
                    <p className="theme-text-secondary mt-1 text-sm">
                      {locationLabel}
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-6 theme-text-secondary">
                  {status === "granted"
                    ? "Nearby venue discovery is ready for this account."
                    : "Turn on location to surface the nearest complexes and tighter booking suggestions."}
                </p>
                {locationError ? (
                  <div className="mt-4 rounded-2xl border border-amber-500/20 bg-amber-500/10 px-3 py-3 text-sm text-amber-200">
                    {locationError}
                  </div>
                ) : null}
              </div>

              <div className="rounded-[1.05rem] border theme-border bg-[color-mix(in_srgb,var(--surface-0)_92%,transparent)] p-5 shadow-[0_24px_72px_var(--card-shadow)]">
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--brand-primary)]">
                  Current rollout
                </p>
                <div className="mt-4 space-y-3">
                  {[
                    "Sidebar-first desktop app shell",
                    "Venue discovery and booking history previews",
                    "Competition, profile, and alerts information architecture",
                  ].map((item) => (
                    <div
                      key={item}
                      className="flex items-start gap-3 rounded-[1rem] border theme-border bg-white/5 px-3 py-3 text-sm theme-text-secondary"
                    >
                      <div className="mt-0.5 h-2.5 w-2.5 rounded-full bg-[var(--brand-primary)]" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section
            id="shell-search"
            className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(18rem,0.85fr)]"
          >
            <div className="rounded-[1.05rem] border theme-border bg-[color-mix(in_srgb,var(--surface-0)_90%,transparent)] p-6 shadow-[0_24px_72px_var(--card-shadow)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--brand-primary)]">
                    Global Search
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold">
                    Jump into the right workflow fast.
                  </h2>
                </div>
                <span className="rounded-full border theme-border bg-white/5 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] theme-text-muted">
                  {filteredEntryPoints.length} results
                </span>
              </div>

              <div className="mt-6 grid gap-3 md:grid-cols-2">
                {filteredEntryPoints.map((item) => (
                  <a
                    key={item.id}
                    href={item.href}
                  className="app-card-interactive app-focus-ring group rounded-[1rem] border theme-border bg-[linear-gradient(135deg,color-mix(in_srgb,var(--surface-2)_92%,transparent),transparent)] p-4"
                >
                    <div className="flex items-start gap-4">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl accent-info">
                        <item.icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold theme-text-primary group-hover:text-[var(--brand-primary)]">
                          {item.label}
                        </p>
                        <p className="mt-2 text-sm leading-6 theme-text-secondary">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            </div>

            <div className="rounded-[1.05rem] border theme-border bg-[color-mix(in_srgb,var(--surface-0)_90%,transparent)] p-6 shadow-[0_24px_72px_var(--card-shadow)]">
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--brand-primary)]">
                Top Bar Pattern
              </p>
              <div className="mt-4 space-y-3">
                {shellFeatureCards.map((item) => (
                  <a
                    key={item.title}
                    href={item.href}
                  className={`app-hover-secondary app-focus-ring flex items-center justify-between rounded-[1rem] border theme-border bg-white/5 px-4 py-3 text-sm ${item.accentClass}`}
                >
                    <span className="inline-flex items-center gap-3">
                      <item.icon className="h-4 w-4" />
                      <span className="theme-text-primary">{item.title}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 theme-text-muted" />
                  </a>
                ))}
              </div>
            </div>
          </section>

          <section
            id="shell-history"
            className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(18rem,0.85fr)]"
          >
            <div className="rounded-[1.05rem] border theme-border bg-[color-mix(in_srgb,var(--surface-0)_90%,transparent)] p-6 shadow-[0_24px_72px_var(--card-shadow)]">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--brand-primary)]">
                    Upcoming Bookings
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold">
                    History and active passes, redesigned for desktop.
                  </h2>
                </div>
                <Link
                  href="/bookings"
                  className="app-hover-secondary app-focus-ring inline-flex items-center gap-2 rounded-full border theme-border bg-white/5 px-4 py-2 text-sm font-semibold theme-text-primary"
                >
                  Open history
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>

              {bookingError ? (
                <div className="mt-6 rounded-[1.5rem] border border-rose-500/20 bg-rose-500/10 px-4 py-4 text-sm text-rose-200">
                  {bookingError}
                </div>
              ) : isLoadingBookings ? (
                <div className="mt-6 grid gap-3 md:grid-cols-2">
                  {[0, 1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="h-36 animate-pulse rounded-[1.5rem] border theme-border bg-white/5"
                    />
                  ))}
                </div>
              ) : upcomingBookings.length === 0 ? (
                <div className="mt-6 rounded-[1.25rem] border theme-border bg-[linear-gradient(135deg,color-mix(in_srgb,var(--surface-2)_94%,transparent),transparent)] p-8">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--brand-primary)]/12 text-[var(--brand-primary)]">
                    <CalendarClock className="h-6 w-6" />
                  </div>
                  <h3 className="mt-5 text-xl font-semibold">
                    No upcoming bookings yet.
                  </h3>
                  <p className="mt-3 max-w-xl text-sm leading-6 theme-text-secondary">
                    Once this account books an indoor complex, upcoming sessions
                    and QR-ready history cards will appear here.
                  </p>
                </div>
              ) : (
                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  {upcomingBookings.map((booking) => (
                    <Link
                      key={booking.id}
                      href="/bookings"
                      className="app-card-interactive app-focus-ring rounded-[1rem] border theme-border bg-[linear-gradient(135deg,color-mix(in_srgb,var(--surface-2)_94%,transparent),transparent)] p-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className={`rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] ${
                          booking.status === "upcoming"
                            ? "accent-info"
                            : booking.status === "confirmed"
                              ? "accent-success"
                              : booking.status === "pending"
                                ? "accent-warning"
                                : "accent-violet"
                        }`}>
                          {booking.status}
                        </span>
                        <span className="text-sm font-semibold theme-text-primary">
                          {booking.formattedPrice}
                        </span>
                      </div>
                      <h3 className="mt-4 text-lg font-semibold theme-text-primary">
                        {booking.venue}
                      </h3>
                      <p className="mt-1 text-sm theme-text-secondary">
                        {booking.sport}
                      </p>
                      <div className="mt-4 space-y-2 text-sm theme-text-secondary">
                        <p>{booking.date}</p>
                        <p>{formatBookingTime(booking)}</p>
                        <p>{booking.location}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div
              id="shell-alerts"
              className="rounded-[1.05rem] border theme-border bg-[color-mix(in_srgb,var(--surface-0)_90%,transparent)] p-6 shadow-[0_24px_72px_var(--card-shadow)]"
            >
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--brand-primary)]">
                Alerts & Readiness
              </p>
              <div className="mt-5 space-y-4">
                {[
                  {
                    title: "Email verification",
                    value: isEmailVerified ? "Complete" : "Needs attention",
                    accentClass: isEmailVerified ? "accent-success" : "accent-warning",
                  },
                  {
                    title: "Phone verification",
                    value: isPhoneVerified ? "Complete" : "Pending",
                    accentClass: isPhoneVerified ? "accent-success" : "accent-warning",
                  },
                  {
                    title: "Announcements lane",
                    value: "Reserved in the shell for future dashboard notices.",
                    accentClass: "accent-info",
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-[1rem] border theme-border bg-white/5 p-4"
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] theme-text-muted">
                      {item.title}
                    </p>
                    <p className={`mt-3 inline-flex rounded-full border px-2.5 py-1 text-sm font-semibold ${item.accentClass}`}>
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section
            id="shell-compete"
            className="mt-6 rounded-[1.05rem] border theme-border bg-[color-mix(in_srgb,var(--surface-0)_90%,transparent)] p-6 shadow-[0_24px_72px_var(--card-shadow)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--brand-primary)]">
                  Compete
                </p>
                <h2 className="mt-2 text-2xl font-semibold">
                  League, tournament, and challenge surfaces organized for
                  desktop.
                </h2>
              </div>
              <Link
                href="/leagues/1/auction"
                className="app-hover-primary app-focus-ring inline-flex items-center gap-2 rounded-full bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-semibold text-[#04130a]"
              >
                Open live auction
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-3">
              {[
                {
                  title: "Live Auctions",
                  body: "The current web competition surface already exists, so the shell elevates it as the primary desktop compete entrypoint.",
                  icon: Trophy,
                  href: "/leagues/1/auction",
                  accentClass: "accent-warning",
                },
                {
                  title: "Tournaments",
                  body: "The dashboard now reserves a dedicated area for tournament list, detail, and host workflows carried over from the mobile IA.",
                  icon: Users,
                  href: "#shell-compete",
                  accentClass: "accent-info",
                },
                {
                  title: "Challenges",
                  body: "Challenges stay visible as a first-class navigation lane in the web shell rather than being buried inside mobile actions.",
                  icon: Target,
                  href: "#shell-compete",
                  accentClass: "accent-coral",
                },
              ].map((card) => (
                <a
                  key={card.title}
                  href={card.href}
                  className="app-card-interactive app-focus-ring rounded-[1rem] border theme-border bg-[linear-gradient(135deg,color-mix(in_srgb,var(--surface-2)_94%,transparent),transparent)] p-5"
                >
                  <div className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${card.accentClass}`}>
                    <card.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold theme-text-primary">
                    {card.title}
                  </h3>
                  <p className="mt-3 text-sm leading-6 theme-text-secondary">
                    {card.body}
                  </p>
                </a>
              ))}
            </div>
          </section>

          <section id="shell-profile" className="mt-6 pb-8">
            <div className="rounded-[1.05rem] border theme-border bg-[color-mix(in_srgb,var(--surface-0)_90%,transparent)] p-6 shadow-[0_24px_72px_var(--card-shadow)]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--brand-primary)]">
                    Profile Stack
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold">
                    Desktop space for the full player-facing profile ecosystem.
                  </h2>
                </div>
                <Link
                href="/account"
                className="app-hover-secondary app-focus-ring inline-flex items-center gap-2 rounded-full border theme-border bg-white/5 px-4 py-2 text-sm font-semibold theme-text-primary"
              >
                  Open account
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {[
                  { title: "Edit Profile", icon: UserRound },
                  { title: "Team & Registration", icon: Users },
                  { title: "Points, Promos, Favourites", icon: Heart },
                  { title: "Settings, Safety, About", icon: Settings },
                ].map((item, index) => (
                  <div
                    key={item.title}
                    className="app-card-interactive rounded-[1rem] border theme-border bg-[linear-gradient(135deg,color-mix(in_srgb,var(--surface-2)_94%,transparent),transparent)] p-5"
                  >
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${
                        index === 0
                          ? "accent-info"
                          : index === 1
                            ? "accent-warning"
                            : index === 2
                              ? "accent-coral"
                              : "accent-violet"
                      }`}
                    >
                      <item.icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-lg font-semibold theme-text-primary">
                      {item.title}
                    </h3>
                    <p className="mt-3 text-sm leading-6 theme-text-secondary">
                      This shell groups the mobile profile stack into clearer
                      desktop areas without changing the underlying account
                      flow.
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
