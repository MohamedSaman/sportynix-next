"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { usePathname } from "next/navigation";

interface LoadingOverlayContextValue {
  hideLoading: () => void;
  showLoading: (message?: string, options?: { autoHideMs?: number; navigation?: boolean }) => void;
}

const LoadingOverlayContext = createContext<LoadingOverlayContextValue | undefined>(undefined);

export function LoadingOverlayProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const frameRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const failSafeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navigationPendingRef = useRef(false);
  const previousPathnameRef = useRef(pathname);
  const [isVisible, setIsVisible] = useState(false);
  const [message, setMessage] = useState("Loading...");

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (failSafeTimerRef.current) {
      clearTimeout(failSafeTimerRef.current);
      failSafeTimerRef.current = null;
    }
  }, []);

  const hideLoading = useCallback(() => {
    clearTimer();
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    navigationPendingRef.current = false;
    setIsVisible(false);
  }, [clearTimer]);

  const showLoading = useCallback((nextMessage = "Loading...", options?: { autoHideMs?: number; navigation?: boolean }) => {
    clearTimer();
    navigationPendingRef.current = options?.navigation ?? false;
    setMessage(nextMessage);
    setIsVisible(true);
    if (navigationPendingRef.current) {
      failSafeTimerRef.current = setTimeout(() => {
        navigationPendingRef.current = false;
        setIsVisible(false);
        failSafeTimerRef.current = null;
      }, 5000);
    }
    if (options?.autoHideMs) {
      timerRef.current = setTimeout(() => {
        navigationPendingRef.current = false;
        setIsVisible(false);
        timerRef.current = null;
      }, options.autoHideMs);
    }
  }, [clearTimer]);

  useEffect(() => {
    const handleDocumentClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) {
        return;
      }

      // Web app pages show their own progress; covering them would slow down scoring
      if (target.closest(".sx-app")) {
        return;
      }

      const button = target.closest("button");
      if (button instanceof HTMLButtonElement) {
        if (button.dataset.disableLoader === "true" || button.disabled) {
          return;
        }
        showLoading(button.dataset.loaderMessage || "Loading...", { autoHideMs: 1200 });
        return;
      }

      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) {
        return;
      }

      const href = anchor.getAttribute("href");
      if (!href || anchor.target === "_blank" || anchor.hasAttribute("download")) {
        return;
      }

      const currentUrl = new URL(window.location.href);
      const nextUrl = href.startsWith("http")
        ? new URL(href)
        : new URL(href, window.location.origin);

      const isHashOnlyLink = href.startsWith("#");
      const isSamePageHashLink = Boolean(nextUrl.hash)
        && nextUrl.pathname === currentUrl.pathname
        && nextUrl.origin === currentUrl.origin;

      if (isHashOnlyLink || isSamePageHashLink) {
        showLoading(anchor.dataset.loaderMessage || "Loading...", { autoHideMs: 450 });
        return;
      }

      const isInternalLink = href.startsWith("/") || href.startsWith(window.location.origin);
      if (!isInternalLink) {
        return;
      }

      showLoading(anchor.dataset.loaderMessage || "Loading...", { navigation: true });
    };

    document.addEventListener("click", handleDocumentClick, true);
    return () => document.removeEventListener("click", handleDocumentClick, true);
  }, [showLoading]);

  useEffect(() => {
    if (!navigationPendingRef.current || !isVisible) {
      return;
    }

    if (previousPathnameRef.current === pathname) {
      return;
    }

    previousPathnameRef.current = pathname;
    clearTimer();
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = requestAnimationFrame(() => {
        timerRef.current = setTimeout(() => {
          hideLoading();
          timerRef.current = null;
        }, 220);
      });
    });

    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };
  }, [clearTimer, hideLoading, isVisible, pathname]);

  useEffect(() => () => {
    clearTimer();
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
    }
  }, [clearTimer]);

  useEffect(() => {
    const handleWindowComplete = () => {
      if (navigationPendingRef.current) {
        hideLoading();
      }
    };

    window.addEventListener("pageshow", handleWindowComplete);
    window.addEventListener("focus", handleWindowComplete);
    return () => {
      window.removeEventListener("pageshow", handleWindowComplete);
      window.removeEventListener("focus", handleWindowComplete);
    };
  }, [hideLoading]);

  const value = useMemo<LoadingOverlayContextValue>(() => ({
    hideLoading,
    showLoading,
  }), [hideLoading, showLoading]);

  return (
    <LoadingOverlayContext.Provider value={value}>
      {children}
      <AnimatePresence>
        {isVisible ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center backdrop-blur-md"
            style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 82%, transparent)" }}
          >
            <div className="flex flex-col items-center gap-5">
              <div className="relative h-20 w-20">
                <motion.div
                  className="absolute inset-0 rounded-full border border-[var(--brand-primary)]/20"
                  animate={{ scale: [1, 1.18, 1], opacity: [0.35, 0.8, 0.35] }}
                  transition={{ duration: 1.6, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
                />
                <motion.div
                  className="absolute inset-3 rounded-full border-4 border-transparent border-t-[var(--brand-primary)] border-r-[#00B8E6]"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 0.9, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
                />
                <motion.div
                  className="absolute inset-[1.65rem] rounded-full bg-[var(--brand-primary)]"
                  animate={{ scale: [0.82, 1, 0.82] }}
                  transition={{ duration: 1.1, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
                />
              </div>
              <p className="text-sm font-semibold uppercase tracking-[0.24em] theme-text-primary">
                {message}
              </p>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </LoadingOverlayContext.Provider>
  );
}

export function useLoadingOverlay() {
  const context = useContext(LoadingOverlayContext);
  if (!context) {
    throw new Error("useLoadingOverlay must be used within a LoadingOverlayProvider");
  }

  return context;
}
