import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Features from "@/components/Features";
import HowItWorks from "@/components/HowItWorks";
import AppShowcase from "@/components/AppShowcase";
import Reviews from "@/components/Reviews";
import TrustSection from "@/components/TrustSection";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-[#18181B]">
      <Navbar />
      <main className="block w-full relative">
        <Hero />
        <Features />
        <HowItWorks />
        <AppShowcase />
        <Reviews />
        <TrustSection />
      </main>
      <Footer />
    </div>
  );
}
