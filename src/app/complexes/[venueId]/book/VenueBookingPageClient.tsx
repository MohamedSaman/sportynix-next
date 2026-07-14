"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import VenueBookingExperience from "@/components/venues/VenueBookingExperience";
import type { VenueDetail } from "@/lib/sportynix-venues";

export default function VenueBookingPageClient({
  venue,
  venueId,
}: {
  venue: VenueDetail;
  venueId: string;
}) {
  const router = useRouter();
  const { accessToken, isAuthenticated, isReady } = useAuth();

  useEffect(() => {
    if (isReady && !isAuthenticated) {
      router.replace(`/auth/sign-in?next=${encodeURIComponent(`/complexes/${venueId}/book`)}`);
    }
  }, [isAuthenticated, isReady, router, venueId]);

  if (!isReady || !isAuthenticated || !accessToken) {
    return null;
  }

  return <VenueBookingExperience accessToken={accessToken} venue={venue} />;
}
