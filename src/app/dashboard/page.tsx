import type { Metadata } from "next";
import DashboardClient from "./DashboardClient";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Authenticated Sportynix dashboard for indoor complex discovery, browser bookings, auctions, and live account activity.",
  alternates: {
    canonical: "https://sportynix.com/dashboard",
  },
};

export default function DashboardPage() {
  return <DashboardClient />;
}
