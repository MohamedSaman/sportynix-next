import type { Metadata } from "next";
import Link from "next/link";
import AuctionLiveClient from "./AuctionLiveClient";
import Footer from "@/components/Footer";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type PageParams = Promise<{ leagueId: string }>;

const apiBase =
  process.env.SPORTYNIX_API_URL?.replace(/\/$/, "") ??
  process.env.NEXT_PUBLIC_SPORTYNIX_API_URL?.replace(/\/$/, "") ??
  (process.env.NODE_ENV === "development"
    ? "http://127.0.0.1:8000"
    : "https://api.sportynix.com");

async function getAuctionSnapshot(leagueId: string) {
  const response = await fetch(`${apiBase}/api/auction/sessions/league/${leagueId}/`, {
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  return response.json();
}

export async function generateMetadata({
  params,
}: {
  params: PageParams;
}): Promise<Metadata> {
  const { leagueId } = await params;
  const snapshot = await getAuctionSnapshot(leagueId);

  return {
    title: snapshot ? `${snapshot.league_name} Auction` : "League Auction",
    description: snapshot
      ? `Live auction board for ${snapshot.league_name}.`
      : "Live Sportynix league auction board.",
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function LeagueAuctionPage({
  params,
}: {
  params: PageParams;
}) {
  const { leagueId } = await params;
  const snapshot = await getAuctionSnapshot(leagueId);

  if (!snapshot) {
    return (
      <>
        <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(49,94,251,0.16),_transparent_24%),linear-gradient(180deg,#07111f_0%,#08101d_42%,#050b14_100%)] px-4 pb-16 pt-6 text-white">
          <div className="mx-auto mb-5 flex max-w-[1680px] px-0 sm:px-2 lg:px-4">
            <Link
              href="/#live-events"
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/6 px-4 py-2 text-sm font-bold text-slate-200 transition hover:border-[#315efb]/40 hover:bg-[#315efb]/12 hover:text-white"
            >
              Back
            </Link>
          </div>
          <div className="mx-auto max-w-3xl rounded-[32px] border border-white/10 bg-white/6 p-10 text-center backdrop-blur">
            <p className="text-xs uppercase tracking-[0.35em] text-[#76a0ff]">
              Sportynix Live Auction
            </p>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight">
              Auction Not Available
            </h1>
            <p className="mt-4 text-sm leading-7 text-white/70">
              This league auction has not been published yet, or it is not publicly
              visible at the moment.
            </p>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <main>
        <AuctionLiveClient initialSnapshot={snapshot} apiBase={apiBase} />
      </main>
      <Footer />
    </>
  );
}
