import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ComplexesShowcaseClient from "./ComplexesShowcaseClient";
import { discoverVenues, type VenueSummary } from "@/lib/sportynix-venues";

export const metadata: Metadata = {
  title: "Complex Discovery",
  description:
    "Browse Sportynix indoor complexes with venue details, location information, and sports listings in a read-only discovery experience.",
  alternates: {
    canonical: "https://sportynix.com/complexes",
  },
};

async function getComplexes(): Promise<VenueSummary[]> {
  try {
    const response = await discoverVenues({
      featured: false,
      limit: 24,
      page: 1,
      perPage: 24,
      venueCategory: "indoor",
    });

    return response.results ?? [];
  } catch {
    return [];
  }
}

export default async function ComplexesPage() {
  const venues = await getComplexes();

  return (
    <>
      <Navbar />
      <ComplexesShowcaseClient venues={venues} />
      <Footer />
    </>
  );
}
