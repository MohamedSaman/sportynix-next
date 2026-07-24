"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  Download,
  MessageSquare,
  Menu,
  Moon,
  Newspaper,
  Bell,
  Search,
  Radio,
  Shield,
  Sparkles,
  Sun,
  UserCircle2,
  Users2,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useLoadingOverlay } from "@/components/ui/LoadingOverlayProvider";
import { useTheme } from "@/components/theme/ThemeProvider";
import { toAbsoluteSportynixUrl } from "@/lib/sportynix-venues";

interface MegaLink {
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
}

interface MegaGroup {
  description: string;
  items: MegaLink[];
  title: string;
}

interface MegaMenuItem {
  groups: MegaGroup[];
  key: string;
  title: string;
}

type NavItem =
  | { href: string; kind: "link"; title: string }
  | { kind: "mega"; menu: MegaMenuItem; title: string };

const megaMenus: MegaMenuItem[] = [
  {
    key: "overview",
    title: "Overview",
    groups: [
      {
        title: "Platform overview",
        description: "Start with the public front door and product story.",
        items: [
          { title: "Home", href: "/", description: "Sportynix landing page and public product overview.", icon: Sparkles },
          { title: "About us", href: "/about", description: "Company direction, mission, and product vision.", icon: Building2 },
          { title: "Community", href: "/community", description: "How the platform supports teams and player networks.", icon: Users2 },
        ],
      },
      {
        title: "Why Sportynix",
        description: "See what the platform is built to solve.",
        items: [
          { title: "Features", href: "/#features", description: "Core capabilities across bookings, teams, and events.", icon: Sparkles },
          { title: "How it works", href: "/#how-it-works", description: "The end-to-end browser and app workflow explained.", icon: ArrowRight },
          { title: "Reviews", href: "/#reviews", description: "What venue operators and players say after using the platform.", icon: BookOpen },
        ],
      },
      {
        title: "Current activity",
        description: "Jump into live parts of the public site.",
        items: [
          { title: "Live events", href: "/#live-events", description: "Current public event activity and spotlight content.", icon: Radio },
          { title: "Blog", href: "/blog", description: "Platform updates, launches, and product writing.", icon: Newspaper },
        ],
      },
    ],
  },
  {
    key: "solutions",
    title: "Solutions",
    groups: [
      {
        title: "For players",
        description: "Discover and manage personal booking activity.",
        items: [
          { title: "Indoor complexes", href: "/complexes", description: "Search venues and open live slot availability from the browser.", icon: Building2 },
          { title: "Booking history", href: "/bookings", description: "Review active bookings, filters, and QR-based check-in passes.", icon: CalendarDays },
          { title: "Dashboard", href: "/dashboard", description: "Signed-in entry point for authenticated Sportynix workflows.", icon: UserCircle2 },
        ],
      },
      {
        title: "For venues",
        description: "Operational visibility for listings and reservations.",
        items: [
          { title: "Venue discovery", href: "/complexes", description: "Public listing visibility designed to drive venue traffic.", icon: Building2 },
          { title: "Browser booking flow", href: "/complexes", description: "Live availability, holds, and confirmations directly on the web.", icon: Sparkles },
        ],
      },
      {
        title: "For organizers",
        description: "Support leagues, public events, and engagement loops.",
        items: [
          { title: "Leagues and auctions", href: "/leagues/1/auction", description: "Competitive flows and live event tooling for organizers.", icon: Users2 },
          { title: "Community and support", href: "/community", description: "Audience-building and player communication touchpoints.", icon: CircleHelp },
        ],
      },
    ],
  },
  {
    key: "products",
    title: "Products",
    groups: [
      {
        title: "Booking stack",
        description: "The web and app booking experience.",
        items: [
          { title: "Complex browsing", href: "/complexes", description: "Venue pages, sports, and live browser booking entry.", icon: Building2 },
          { title: "Booking confirmation", href: "/bookings", description: "Post-booking QR confirmation and authenticated pass access.", icon: CalendarDays },
        ],
      },
      {
        title: "Account experience",
        description: "Signed-in paths and persistent user access.",
        items: [
          { title: "Sign in", href: "/auth/sign-in", description: "Access the authenticated Sportynix workspace on the web.", icon: Shield },
          { title: "Register", href: "/auth/register", description: "Create a new account and move into dashboard flows.", icon: Download },
          { title: "Dashboard", href: "/dashboard", description: "Central hub for account-level navigation and next actions.", icon: UserCircle2 },
        ],
      },
      {
        title: "Content and discovery",
        description: "Public trust and brand surfaces.",
        items: [
          { title: "Blog", href: "/blog", description: "Product notes, platform news, and long-form updates.", icon: Newspaper },
          { title: "Help", href: "/help", description: "Support content and customer assistance entry points.", icon: CircleHelp },
        ],
      },
    ],
  },
  {
    key: "resources",
    title: "Resources",
    groups: [
      {
        title: "Documentation and support",
        description: "Help users understand policies and next steps.",
        items: [
          { title: "Help center", href: "/help", description: "Support content, guidance, and troubleshooting paths.", icon: CircleHelp },
          { title: "Terms", href: "/terms", description: "Platform terms governing product use and bookings.", icon: BookOpen },
          { title: "Privacy", href: "/privacy", description: "Data handling and customer privacy policy details.", icon: Shield },
        ],
      },
      {
        title: "Business contact",
        description: "Company and commercial conversations.",
        items: [
          { title: "Contact us", href: "/contact", description: "Reach the team for partnerships, support, or general inquiries.", icon: ArrowRight },
          { title: "Press", href: "/press", description: "Media-facing material and company contact direction.", icon: Newspaper },
        ],
      },
      {
        title: "Customer reading",
        description: "Supporting information for confident adoption.",
        items: [
          { title: "Refund policy", href: "/refund-policy", description: "Booking and payment policy references for customers.", icon: CalendarDays },
          { title: "Careers", href: "/careers", description: "Hiring information and future team growth.", icon: Users2 },
        ],
      },
    ],
  },
];

const topNavItems: NavItem[] = [
  { kind: "mega", title: "Overview", menu: megaMenus[0] },
  { kind: "mega", title: "Solutions", menu: megaMenus[1] },
  { kind: "mega", title: "Products", menu: megaMenus[2] },
  { kind: "link", title: "Pricing", href: "/refund-policy" },
  { kind: "mega", title: "Resources", menu: megaMenus[3] },
  { kind: "link", title: "Contact us", href: "/contact" },
];

const utilityLinks = [
  { title: "Help center", href: "/help" },
];

function isRouteMatch(pathname: string, href: string) {
  const baseHref = href.split("#")[0];
  if (!baseHref || baseHref === "/") {
    return pathname === "/";
  }
  return pathname === baseHref || pathname.startsWith(`${baseHref}/`);
}

function getPrimaryActiveNav(pathname: string) {
  if (pathname === "/" || pathname === "/about" || pathname === "/community" || pathname === "/blog") {
    return "Overview";
  }
  if (pathname.startsWith("/complexes") || pathname.startsWith("/bookings") || pathname.startsWith("/leagues")) {
    return "Solutions";
  }
  if (
    pathname.startsWith("/auth")
    || pathname.startsWith("/dashboard")
    || pathname.startsWith("/account")
    || pathname.startsWith("/verify-email")
  ) {
    return "Products";
  }
  if (pathname === "/refund-policy") {
    return "Pricing";
  }
  if (pathname === "/contact") {
    return "Contact us";
  }
  if (
    pathname === "/help"
    || pathname === "/terms"
    || pathname === "/privacy"
    || pathname === "/press"
    || pathname === "/careers"
    || pathname === "/cookies"
    || pathname === "/gdpr"
    || pathname === "/status"
    || pathname === "/delete-account"
    || pathname === "/refund-request"
  ) {
    return "Resources";
  }

  return null;
}

function isSamePageAnchor(pathname: string, href: string) {
  const [baseHref, hash] = href.split("#");
  return Boolean(hash) && (!baseHref || baseHref === pathname);
}

function getUserDisplayName(user: {
  first_name?: string | null;
  full_name?: string | null;
  username?: string | null;
}) {
  return user.first_name || user.full_name || user.username || "Sportynix User";
}

export default function Navbar() {
  const pathname = usePathname();
  const { user, isAuthenticated, isReady } = useAuth();
  const { showLoading } = useLoadingOverlay();
  const { isDark, toggleTheme } = useTheme();
  const isThemeReady = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mobileExpandedMenuKey, setMobileExpandedMenuKey] = useState<string | null>(null);
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);
  const [activeGroupIndex, setActiveGroupIndex] = useState(0);
  const activePrimaryNav = useMemo(() => getPrimaryActiveNav(pathname), [pathname]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setIsMobileMenuOpen(false);
      setMobileExpandedMenuKey(null);
      setOpenMenuKey(null);
      setActiveGroupIndex(0);
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  const activeMegaMenu = useMemo(
    () => megaMenus.find((menu) => menu.key === openMenuKey) ?? null,
    [openMenuKey],
  );

  const activeMegaGroup =
    activeMegaMenu?.groups[activeGroupIndex] ?? activeMegaMenu?.groups[0] ?? null;
  const shouldShowOpenAppCta = pathname === "/";
  const isDashboardShell = pathname.startsWith("/dashboard");
  const userDisplayName = getUserDisplayName(user ?? {});
  const userEmail = user?.email || "Authenticated account";
  const userAvatar = toAbsoluteSportynixUrl(user?.profile_picture ?? null);

  return (
    <motion.header
      initial={{ y: -96 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        isDashboardShell || isScrolled || isMobileMenuOpen
          ? "theme-border border-b backdrop-blur-xl theme-shadow"
          : "backdrop-blur-md"
      }`}
      style={{ backgroundColor: isDashboardShell || isScrolled || isMobileMenuOpen ? "color-mix(in srgb, var(--surface-0) 96%, transparent)" : "color-mix(in srgb, var(--surface-0) 88%, transparent)" }}
    >
      <nav className="relative mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8" onMouseLeave={() => setOpenMenuKey(null)}>
        <div className="flex h-16 items-center justify-between gap-6 lg:h-18">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              onClick={() => showLoading("Loading page...")}
              className={isDashboardShell ? "flex h-16 items-center gap-3 border-r pr-6 theme-border" : "flex items-center gap-3"}
            >
              <Image
                src="/images/logo.png"
                alt="Sportynix Logo"
                width={42}
                height={42}
                className="h-10 w-10 rounded-xl"
                priority
              />
              <div className="min-w-0">
                <span className="block text-lg font-semibold tracking-tight theme-text-primary">Sportynix</span>
                <span className="hidden text-[11px] uppercase tracking-[0.24em] theme-text-muted sm:block">
                  Your Sportsworld
                </span>
              </div>
            </Link>

            <div className="hidden items-center gap-1 xl:flex">
              {(isDashboardShell ? [] : topNavItems).map((item) => {
                if (item.kind === "link") {
                  const isActive = activePrimaryNav === item.title;
                  return (
                    <Link
                      key={item.title}
                      href={item.href}
                      data-loader-message="Loading page..."
                      className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-[#155EEF]/10 text-[#155EEF]"
                          : "theme-text-secondary hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {item.title}
                    </Link>
                  );
                }

                const isActive = activePrimaryNav === item.title;

                return (
                  <button
                    key={item.title}
                    type="button"
                    onMouseEnter={() => {
                      setOpenMenuKey(item.menu.key);
                      setActiveGroupIndex(0);
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                      isActive || openMenuKey === item.menu.key
                        ? "bg-[#155EEF]/10 text-[#155EEF]"
                        : "theme-text-secondary hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {item.title}
                    <ChevronDown className={`h-4 w-4 transition-transform ${openMenuKey === item.menu.key ? "rotate-180" : ""}`} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="hidden items-center gap-3 xl:flex">
            {isDashboardShell ? (
              <>
                <label
                  className="flex h-11 min-w-[15rem] items-center gap-3 rounded-full border px-4 theme-border theme-text-secondary"
                  style={{ backgroundColor: "var(--surface-0)" }}
                >
                  <Search className="h-4 w-4" />
                  <input
                    type="search"
                    value=""
                    readOnly
                    placeholder="Search"
                    aria-label="Search"
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </label>

                <button
                  type="button"
                  data-disable-loader="true"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors theme-text-secondary hover:text-[var(--text-primary)]"
                  style={{ backgroundColor: "var(--surface-0)" }}
                  aria-label="Chats"
                >
                  <MessageSquare className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  data-disable-loader="true"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors theme-text-secondary hover:text-[var(--text-primary)]"
                  style={{ backgroundColor: "var(--surface-0)" }}
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                </button>
              </>
            ) : utilityLinks.map((link) => (
              <Link
                key={link.title}
                href={link.href}
                data-loader-message="Loading page..."
                className="text-sm font-medium transition-colors theme-text-secondary hover:text-[var(--text-primary)]"
              >
                {link.title}
              </Link>
            ))}

            <button
              type="button"
              onClick={toggleTheme}
              data-disable-loader="true"
              className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors theme-text-secondary hover:text-[var(--text-primary)] ${
                isDashboardShell ? "" : "border theme-border"
              }`}
              style={{ backgroundColor: "var(--surface-0)" }}
              aria-label={isThemeReady ? (isDark ? "Switch to light theme" : "Switch to dark theme") : "Toggle theme"}
            >
              {isThemeReady ? (
                isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {isReady && isAuthenticated && !shouldShowOpenAppCta ? (
              <Link href="/dashboard" onClick={() => showLoading("Opening dashboard...")}>
                <div
                  className={`inline-flex items-center gap-3 rounded-full border px-3 py-2 text-sm font-medium transition-colors ${
                    isRouteMatch(pathname, "/dashboard")
                      ? "border-[#155EEF]/20 bg-[#155EEF]/8 theme-text-primary"
                      : "theme-border theme-text-secondary hover:text-[var(--text-primary)]"
                  }`}
                  style={isRouteMatch(pathname, "/dashboard") ? undefined : { backgroundColor: "var(--surface-0)" }}
                >
                  <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#155EEF]/12 text-[#155EEF]">
                    {userAvatar ? (
                      <img
                        src={userAvatar}
                        alt={userDisplayName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-sm font-semibold uppercase">
                        {userDisplayName.slice(0, 1)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="block max-w-28 truncate text-sm font-semibold theme-text-primary">
                      {userDisplayName}
                    </span>
                    <span className="block max-w-36 truncate text-xs theme-text-muted">
                      {userEmail}
                    </span>
                  </div>
                </div>
              </Link>
            ) : (
              <Link
                href={isReady && isAuthenticated ? "/dashboard" : "/auth/sign-in"}
                data-loader-message="Opening app..."
                className="inline-flex items-center gap-2 rounded-full bg-[#155EEF] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0047D4]"
              >
                <Shield className="h-4 w-4" />
                Open App
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((current) => !current)}
            data-disable-loader="true"
            className="rounded-lg p-2 theme-text-secondary transition-colors xl:hidden"
            style={{ backgroundColor: "transparent", color: "var(--text-secondary)" }}
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        <AnimatePresence>
          {activeMegaMenu && activeMegaGroup ? (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="absolute left-0 right-0 top-[4.55rem] hidden overflow-hidden border-t xl:block theme-border theme-shadow"
              style={{ backgroundColor: "var(--surface-0)" }}
            >
              <div className="grid min-h-[28rem] grid-cols-[20rem_1fr]">
                <div className="border-r p-6 theme-border" style={{ backgroundColor: "var(--surface-1)" }}>
                  <div className="space-y-2">
                    {activeMegaMenu.groups.map((group, index) => (
                      <button
                        key={group.title}
                        type="button"
                        data-disable-loader="true"
                        onMouseEnter={() => setActiveGroupIndex(index)}
                        className={`w-full rounded-2xl px-4 py-3 text-left transition-colors ${
                          activeGroupIndex === index
                            ? "theme-text-primary"
                            : "theme-text-secondary"
                        }`}
                        style={activeGroupIndex === index ? { backgroundColor: "var(--surface-3)" } : undefined}
                      >
                        <span className="block text-sm font-semibold">{group.title}</span>
                      </button>
                    ))}
                  </div>

                  <div className="mt-8">
                    <Link
                      href={activeMegaGroup.items[0]?.href || "/"}
                      onClick={() => {
                        const href = activeMegaGroup.items[0]?.href || "/";
                        showLoading("Loading page...", isSamePageAnchor(pathname, href) ? { autoHideMs: 450 } : { navigation: true });
                      }}
                      className="inline-flex w-full items-center justify-center rounded-full border px-5 py-3 text-sm font-semibold transition-colors theme-border theme-text-primary"
                      style={{ backgroundColor: "var(--surface-0)" }}
                    >
                      Explore this section
                    </Link>
                  </div>
                </div>

                <div className="p-7">
                  <div className="flex items-start justify-between gap-6">
                    <div>
                      <p className="text-4xl font-medium tracking-tight theme-text-primary">
                        {activeMegaGroup.title}
                        <span className="ml-3 text-[#155EEF]">{"->"}</span>
                      </p>
                      <p className="mt-4 max-w-3xl text-lg theme-text-secondary">
                        {activeMegaGroup.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOpenMenuKey(null)}
                      data-disable-loader="true"
                      className="rounded-full p-2 transition-colors theme-text-secondary hover:text-[var(--text-primary)]"
                      style={{ backgroundColor: "var(--surface-1)" }}
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-2 xl:grid-cols-3">
                    {activeMegaGroup.items.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => {
                          showLoading("Loading page...", isSamePageAnchor(pathname, item.href) ? { autoHideMs: 450 } : { navigation: true });
                        }}
                        className="group block"
                      >
                        <div className="flex items-start gap-4">
                          <div className="rounded-xl border p-3 text-[#155EEF] transition-colors group-hover:border-[#155EEF]/20 group-hover:bg-[#155EEF]/6 theme-border" style={{ backgroundColor: "var(--surface-1)" }}>
                            <item.icon className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[1.05rem] font-semibold theme-text-primary transition-colors group-hover:text-[#155EEF]">
                              {item.title}
                            </p>
                            <p className="mt-2 text-base leading-8 theme-text-secondary">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </nav>

      <AnimatePresence>
        {isMobileMenuOpen ? (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="absolute inset-x-0 top-full z-[80] border-t xl:hidden theme-border"
            style={{ backgroundColor: "var(--surface-0)", height: "calc(100dvh - 4rem)" }}
          >
            <div className="h-full overflow-y-auto px-4 py-5">
              <div className="space-y-5">
                {(isDashboardShell ? [] : topNavItems).map((item) =>
                  item.kind === "link" ? (
                    <Link
                      key={item.title}
                      href={item.href}
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        showLoading("Loading page...", isSamePageAnchor(pathname, item.href) ? { autoHideMs: 450 } : { navigation: true });
                      }}
                      className="block rounded-2xl border px-4 py-3 theme-border"
                      style={{ backgroundColor: "var(--surface-0)" }}
                    >
                      <span className="text-base font-semibold theme-text-primary">{item.title}</span>
                    </Link>
                  ) : (
                    <div key={item.title} className="rounded-[1.5rem] border theme-border p-4" style={{ backgroundColor: "var(--surface-1)" }}>
                      <button
                        type="button"
                        data-disable-loader="true"
                        onClick={() => setMobileExpandedMenuKey((current) => (current === item.menu.key ? null : item.menu.key))}
                        className="flex w-full items-center justify-between gap-3 text-left"
                      >
                        <div>
                          <p className="text-sm font-semibold theme-text-primary">{item.title}</p>
                          <p className="mt-1 text-xs theme-text-muted">{item.menu.groups[0]?.description}</p>
                        </div>
                        <ChevronDown className={`h-4 w-4 theme-text-secondary transition-transform ${mobileExpandedMenuKey === item.menu.key ? "rotate-180" : ""}`} />
                      </button>
                      {mobileExpandedMenuKey === item.menu.key ? (
                        <div className="mt-4 space-y-3">
                          {item.menu.groups.map((group) => (
                            <div key={`${item.title}-${group.title}`} className="space-y-2">
                              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] theme-text-muted">
                                {group.title}
                              </p>
                              {group.items.map((link) => (
                                <Link
                                  key={`${item.title}-${group.title}-${link.href}`}
                                  href={link.href}
                                  onClick={() => {
                                    setIsMobileMenuOpen(false);
                                    setMobileExpandedMenuKey(null);
                                    showLoading("Loading page...", isSamePageAnchor(pathname, link.href) ? { autoHideMs: 450 } : { navigation: true });
                                  }}
                                  className="block rounded-2xl border theme-border px-4 py-3"
                                  style={{ backgroundColor: "var(--surface-0)" }}
                                >
                                  <span className="block text-sm font-semibold theme-text-primary">{link.title}</span>
                                </Link>
                              ))}
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ),
                )}

                {isDashboardShell ? null : (
                  <div className="space-y-3 border-t pt-4 theme-border">
                    {utilityLinks.map((link) => (
                      <Link
                        key={link.title}
                        href={link.href}
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          showLoading("Loading page...", { navigation: true });
                        }}
                        className="block rounded-2xl border px-4 py-3 text-sm font-semibold theme-border theme-text-primary"
                      >
                        {link.title}
                      </Link>
                    ))}
                  </div>
                )}

                    <button
                      type="button"
                      onClick={toggleTheme}
                      data-disable-loader="true"
                      className="inline-flex w-full items-center justify-center rounded-full border px-5 py-3 text-center text-sm font-semibold theme-border theme-text-primary"
                      aria-label={isThemeReady ? (isDark ? "Switch to light theme" : "Switch to dark theme") : "Toggle theme"}
                    >
                      {isThemeReady ? (
                        isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />
                      ) : (
                        <Moon className="h-4 w-4" />
                      )}
                    </button>

                {isReady && isAuthenticated && !shouldShowOpenAppCta ? (
                  <div className="space-y-3">
                    <Link
                      href="/dashboard"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        showLoading("Opening dashboard...", { navigation: true });
                      }}
                      className="flex items-center gap-3 rounded-[1.5rem] border px-4 py-3 theme-border"
                      style={{ backgroundColor: "var(--surface-0)" }}
                    >
                      <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-[#155EEF]/12 text-[#155EEF]">
                        {userAvatar ? (
                          <img
                            src={userAvatar}
                            alt={userDisplayName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-sm font-semibold uppercase">
                            {userDisplayName.slice(0, 1)}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 text-left">
                        <span className="block truncate text-sm font-semibold theme-text-primary">
                          {userDisplayName}
                        </span>
                        <span className="block truncate text-xs theme-text-muted">
                          {userEmail}
                        </span>
                      </div>
                    </Link>
                  </div>
                ) : (
                  <Link
                    href={isReady && isAuthenticated ? "/dashboard" : "/auth/sign-in"}
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      showLoading("Opening app...", { navigation: true });
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#155EEF] px-5 py-3 text-sm font-semibold text-white"
                  >
                    <Shield className="h-4 w-4" />
                    Open App
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.header>
  );
}
