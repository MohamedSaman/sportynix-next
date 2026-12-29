import type { Metadata } from "next";
import BookingsClient from "./BookingsClient";

export const metadata: Metadata = {
  title: "Booking History",
  description: "Authenticated Sportynix booking history with active booking QR codes and filterable status views.",
  alternates: {
    canonical: "https://sportynix.com/bookings",
  },
};

export default function BookingsPage() {
  return <BookingsClient />;
}
