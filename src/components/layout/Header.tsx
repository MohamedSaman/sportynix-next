"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, MessageSquare, Sun, Moon, LogOut, User as UserIcon, Settings, Menu } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";

interface HeaderProps {
  onToggleSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar }) => {
  const { user, isAuthenticated, logout, unreadNotificationsCount, unreadMessagesCount } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      router.push("/welcome");
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  return (
    <header className="site-header">
      <div className="header-container">
        <div className="header-left">
          {isAuthenticated && (
            <button 
              className="sidebar-toggle-btn hide-desktop" 
              onClick={onToggleSidebar}
              aria-label="Toggle Navigation"
            >
              <Menu size={22} />
            </button>
          )}
          <Link href="/dashboard" className="header-logo">
            <span className="logo-icon">S</span>
            <span className="logo-text">Sportynix</span>
          </Link>
        </div>

        <div className="header-right">
          {/* Theme Switcher */}
          <button 
            className="header-action-btn" 
            onClick={toggleTheme}
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          {isAuthenticated && (
            <>
              {/* Messages Icon */}
              <Link href="/messages" className="header-action-btn relative-badge-container" title="Messages">
                <MessageSquare size={20} />
                {unreadMessagesCount > 0 && (
                  <span className="header-badge">{unreadMessagesCount}</span>
                )}
              </Link>

              {/* Notifications Icon */}
              <Link href="/notifications" className="header-action-btn relative-badge-container" title="Notifications">
                <Bell size={20} />
                {unreadNotificationsCount > 0 && (
                  <span className="header-badge">{unreadNotificationsCount}</span>
                )}
              </Link>

              {/* Profile Dropdown */}
              <div className="profile-dropdown-wrapper" ref={dropdownRef}>
                <button 
                  className="avatar-btn" 
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  aria-expanded={dropdownOpen}
                >
                  <div className="avatar avatar-sm">
                    {user?.profile_picture ? (
                      <img src={user.profile_picture} alt={user?.full_name || "User profile"} />
                    ) : (
                      <span>{user?.first_name?.[0] || user?.username?.[0] || "U"}</span>
                    )}
                  </div>
                </button>

                {dropdownOpen && (
                  <div className="dropdown-menu animate-scale-in">
                    <div className="dropdown-user-info">
                      <p className="dropdown-user-name">{user?.full_name || user?.username || "Sportynix User"}</p>
                      <p className="dropdown-user-email">{user?.email}</p>
                    </div>
                    <hr className="dropdown-divider" />
                    
                    <Link href="/profile" className="dropdown-item" onClick={() => setDropdownOpen(false)}>
                      <UserIcon size={16} />
                      <span>My Profile</span>
                    </Link>
                    
                    <Link href="/profile/settings" className="dropdown-item" onClick={() => setDropdownOpen(false)}>
                      <Settings size={16} />
                      <span>Settings</span>
                    </Link>
                    
                    <hr className="dropdown-divider" />
                    
                    <button className="dropdown-item logout-item" onClick={handleLogout}>
                      <LogOut size={16} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
