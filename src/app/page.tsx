import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import dynamic from "next/dynamic";
import LiveAuctionsSpotlight from "@/components/LiveAuctionsSpotlight";

const Features = dynamic(() => import("@/components/Features"));
const HowItWorks = dynamic(() => import("@/components/HowItWorks"));
const AppShowcase = dynamic(() => import("@/components/AppShowcase"));
const Reviews = dynamic(() => import("@/components/Reviews"));
const TrustSection = dynamic(() => import("@/components/TrustSection"));
const Footer = dynamic(() => import("@/components/Footer"));

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <LiveAuctionsSpotlight />
        <Features />
        <HowItWorks />
        <AppShowcase />
        <Reviews />
        <TrustSection />
      </main>
      <Footer />
    </>
  );
}
