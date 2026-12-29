"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { MapPin, Star, Trophy, Users } from "lucide-react";
import type { HomeStat } from "@/lib/home-stats";

const LOOK = {
  players: { icon: Users, color: "var(--brand-primary)" },
  rating: { icon: Star, color: "#D9A400" },
  venues: { icon: MapPin, color: "var(--brand-secondary)" },
  bookings: { icon: Trophy, color: "var(--brand-accent)" },
};

export default function TrustSection({ stats }: { stats: HomeStat[] }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section className="relative overflow-hidden py-24 lg:py-32" style={{ background: "linear-gradient(180deg, var(--surface-2) 0%, var(--surface-3) 100%)" }}>
      {/* Background */}
      <div className="absolute inset-0">
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[var(--brand-primary)]/30 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[var(--brand-secondary)]/30 to-transparent" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4">
            Trusted by{" "}
            <span className="text-gradient">Players & Venues</span>
          </h2>
          <p className="theme-text-secondary mx-auto max-w-2xl text-lg">
            Book courts, join teams and play
          </p>
        </motion.div>

        {/* Stats Grid */}
        <div 
          ref={ref}
          className="flex flex-wrap justify-center gap-6 lg:gap-8"
        >
          {stats.map(({ id, value, label }, index) => {
            const { icon: Icon, color } = LOOK[id];
            return (
            <motion.div
              key={id}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="w-40 text-center p-6 lg:w-64 lg:p-8 rounded-2xl glass"
            >
              <div 
                className="w-14 h-14 rounded-xl mx-auto mb-4 flex items-center justify-center"
                style={{ 
                  background: `color-mix(in srgb, ${color} 12%, transparent)`,
                  border: `1px solid color-mix(in srgb, ${color} 20%, transparent)`
                }}
              >
                <Icon 
                  className="w-7 h-7" 
                  style={{ color: color }}
                />
              </div>
              <div 
                className="text-3xl lg:text-4xl font-bold mb-2"
                style={{ color: color }}
              >
                {value}
              </div>
              <p className="theme-text-secondary text-sm lg:text-base">
                {label}
              </p>
            </motion.div>
            );
          })}
        </div>

        {/* Brands/Partners */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-16 text-center"
        >
          <p className="theme-text-muted mb-8 text-sm uppercase tracking-widest">
            Featured In
          </p>
          <div className="flex flex-wrap justify-center items-center gap-8 lg:gap-16 opacity-50">
            {["Webxkey", "Forbes", "ESPN", "Wired", "The Verge"].map((brand) => (
              <span 
                key={brand}
                className="theme-text-secondary text-xl font-bold lg:text-2xl"
              >
                {brand}
              </span>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
