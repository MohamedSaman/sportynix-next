import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import dynamic from "next/dynamic";
import { getHomeStats } from "@/lib/home-stats";
import LiveAuctionsSpotlight from "@/components/LiveAuctionsSpotlight";

// The numbers are real and read again every hour
export const revalidate = 3600;

const Features = dynamic(() => import("@/components/Features"));
const HowItWorks = dynamic(() => import("@/components/HowItWorks"));
const AppShowcase = dynamic(() => import("@/components/AppShowcase"));
const Reviews = dynamic(() => import("@/components/Reviews"));
const TrustSection = dynamic(() => import("@/components/TrustSection"));
const Footer = dynamic(() => import("@/components/Footer"));

export default async function Home() {
  const { list, rating } = await getHomeStats();
  return (
    <>
      <Navbar />
      <main>
        <Hero stats={list} />
        <LiveAuctionsSpotlight />
        <Features />
        <HowItWorks />
        <AppShowcase />
        <Reviews rating={rating} />
        <TrustSection stats={list} />
      </main>
      <Footer />
    </>
  );
}
