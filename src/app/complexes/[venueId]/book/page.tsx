import type { Metadata } from "next";
import { notFound } from "next/navigation";
import VenueBookingPageClient from "./VenueBookingPageClient";
import { getVenueDetail } from "@/lib/sportynix-venues";

export const metadata: Metadata = {
  title: "Venue Booking",
  description: "Book a Sportynix venue from the web with live slot availability.",
};

async function getVenue(venueId: string) {
  try {
    return await getVenueDetail(venueId);
  } catch {
    return null;
  }
}

export default async function VenueBookingPage({
  params,
}: {
  params: Promise<{ venueId: string }>;
}) {
  const { venueId } = await params;
  const venue = await getVenue(venueId);

  if (!venue) {
    notFound();
  }

  return <VenueBookingPageClient venue={venue} venueId={venueId} />;
}
