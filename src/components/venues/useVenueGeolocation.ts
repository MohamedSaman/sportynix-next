"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type VenueLocationStatus =
  | "idle"
  | "requesting"
  | "granted"
  | "denied"
  | "unsupported"
  | "error";

export interface VenueCoordinates {
  lat: number;
  lng: number;
}

export function useVenueGeolocation(autoRequest = true) {
  const [status, setStatus] = useState<VenueLocationStatus>("idle");
  const [coordinates, setCoordinates] = useState<VenueCoordinates | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const requestedRef = useRef(false);

  const requestLocation = useCallback(() => {
    if (typeof window === "undefined") {
      return;
    }

    if (!("geolocation" in navigator)) {
      setStatus("unsupported");
      setErrorMessage("Location access is not supported on this device.");
      return;
    }

    setStatus("requesting");
    setErrorMessage(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoordinates({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setStatus("granted");
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setStatus("denied");
          setErrorMessage("Location permission was denied. Showing featured venues instead.");
          return;
        }

        setStatus("error");
        setErrorMessage("Could not get your location. Showing featured venues instead.");
      },
      {
        enableHighAccuracy: true,
        maximumAge: 300000,
        timeout: 10000,
      },
    );
  }, []);

  useEffect(() => {
    if (!autoRequest || requestedRef.current) {
      return;
    }

    requestedRef.current = true;
    const timer = window.setTimeout(() => {
      requestLocation();
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [autoRequest, requestLocation]);

  return {
    coordinates,
    errorMessage,
    requestLocation,
    status,
  };
}
