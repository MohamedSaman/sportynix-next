"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Home, IdCard, MapPin, Play, Trophy, Users } from "lucide-react";

const ITEMS = [
  { name: "Home", href: "/dashboard", icon: Home },
  { name: "Matches", href: "/matches", icon: Play },
  { name: "Tournaments", href: "/tournaments", icon: Trophy },
  { name: "Teams", href: "/teams", icon: Users },
  { name: "Board ID", href: "/player-id", icon: IdCard },
  { name: "Book a court", href: "/complexes", icon: MapPin },
  { name: "My bookings", href: "/bookings", icon: CalendarDays },
];

/** The menu on wide screens. Phones use BottomNav instead. */
export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="app-sidebar hide-mobile">
      <nav className="sidebar-nav" aria-label="Main">
        <ul className="nav-list">
          {ITEMS.map(({ name, href, icon: Icon }) => (
            <li key={name} className="nav-item">
              <Link href={href} className={`nav-link ${pathname === href || pathname.startsWith(href + "/") ? "active-link" : ""}`}>
                <Icon size={20} className="nav-icon" />
                <span className="nav-text">{name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
