"use client";

import React from "react";
import Link from "next/link";
import { Bell, Moon, Sun } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/components/theme/ThemeProvider";
import { Logo } from "@/components/app/ui";

export default function Header() {
  const { user, unreadNotificationsCount: unread } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  return (
    <header className="site-header">
      <div className="header-container">
        <Link href="/dashboard" className="header-logo">
          <span className="logo-icon">S</span>
          <span className="logo-text">Sportynix</span>
        </Link>
        <div className="header-right">
          <button type="button" className="header-action-btn" onClick={toggleTheme} aria-label={isDark ? "Light theme" : "Dark theme"}>
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <Link href="/notifications" className="header-action-btn relative-badge-container" aria-label={unread > 0 ? `Notifications, ${unread} new` : "Notifications"}>
            <Bell size={20} />
            {unread > 0 && <span className="header-badge">{unread}</span>}
          </Link>
          <Link href="/profile" className="header-avatar" aria-label="Profile">
            <Logo src={user?.profile_picture} name={user?.first_name || user?.username || "U"} />
          </Link>
        </div>
      </div>
    </header>
  );
}
