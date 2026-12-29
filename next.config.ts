import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Addresses used by the first web app version
  async redirects() {
    return [
      { source: "/email-verify", destination: "/verify-email", permanent: false },
      { source: "/signin", destination: "/auth/sign-in", permanent: false },
      { source: "/signup", destination: "/auth/register", permanent: false },
      { source: "/welcome", destination: "/auth", permanent: false },
      { source: "/matches/new", destination: "/matches", permanent: false },
      { source: "/booking", destination: "/complexes", permanent: false },
      { source: "/booking/history", destination: "/bookings", permanent: false },
      { source: "/venues/:id", destination: "/complexes/:id", permanent: false },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "media.licdn.com",
      },
    ],
  },
};

export default nextConfig;
