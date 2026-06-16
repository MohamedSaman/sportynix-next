"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Trophy, Calendar, Search, User } from "lucide-react";

export const BottomNav: React.FC = () => {
  const pathname = usePathname();

  const tabItems = [
    { name: "Compete", href: "/leagues", icon: Trophy },
    { name: "History", href: "/booking/history", icon: Calendar },
    { name: "Home", href: "/dashboard", icon: Home, isCenter: true },
    { name: "Search", href: "/search", icon: Search },
    { name: "Profile", href: "/profile", icon: User },
  ];

  return (
    <nav className="bottom-nav hide-desktop">
      <div className="bottom-nav-container">
        {tabItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");

          return (
            <Link 
              key={item.name} 
              href={item.href} 
              className={`bottom-nav-item ${isActive ? "active-item" : ""} ${item.isCenter ? "center-item" : ""}`}
            >
              <div className="icon-wrapper">
                <Icon size={item.isCenter ? 24 : 20} className="bottom-nav-icon" />
              </div>
              <span className="bottom-nav-text">{item.name}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;

