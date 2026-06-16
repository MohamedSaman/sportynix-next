"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Home, Trophy, Calendar, Search, MessageSquare, 
  Bell, User, Users, Shield, Zap, LogOut, Award
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface SidebarProps {
  isOpen: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const pathname = usePathname();
  const { user, logout, unreadNotificationsCount, unreadMessagesCount } = useAuth();

  const navItems = [
    { name: "Dashboard", href: "/dashboard", icon: Home },
    { name: "Leagues", href: "/leagues", icon: Trophy },
    { name: "Tournaments", href: "/tournaments", icon: Award },
    { name: "Teams", href: "/teams", icon: Users },
    { name: "Challenges", href: "/challenges", icon: Zap },
    { name: "Bookings", href: "/booking/history", icon: Calendar },
    { name: "Messages", href: "/messages", icon: MessageSquare, badge: unreadMessagesCount },
    { name: "Notifications", href: "/notifications", icon: Bell, badge: unreadNotificationsCount },
    { name: "Search", href: "/search", icon: Search },
    { name: "Profile", href: "/profile", icon: User },
  ];

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  return (
    <>
      {/* Mobile Sidebar Overlay */}
      {isOpen && (
        <div className="sidebar-overlay hide-desktop" onClick={onClose} />
      )}

      <aside className={`app-sidebar ${isOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-content">
          {/* Navigation Links */}
          <nav className="sidebar-nav">
            <ul className="nav-list">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href || pathname.startsWith(item.href + "/");

                return (
                  <li key={item.name} className="nav-item">
                    <Link 
                      href={item.href} 
                      className={`nav-link ${isActive ? "active-link" : ""}`}
                      onClick={onClose}
                    >
                      <Icon size={20} className="nav-icon" />
                      <span className="nav-text">{item.name}</span>
                      
                      {item.badge && item.badge > 0 ? (
                        <span className="nav-badge animate-pulse">{item.badge}</span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Sidebar Footer / User Profile summary */}
          <div className="sidebar-footer">
            <div className="footer-user">
              <div className="avatar avatar-md">
                {user?.profile_picture ? (
                  <img src={user.profile_picture} alt={user?.full_name || "User"} />
                ) : (
                  <span>{user?.first_name?.[0] || user?.username?.[0] || "U"}</span>
                )}
              </div>
              <div className="footer-user-details hide-collapsed">
                <p className="user-name">{user?.full_name || user?.username || "User"}</p>
                <p className="user-points">{user?.points || 0} Points</p>
              </div>
            </div>
            
            <button 
              className="sidebar-logout-btn" 
              onClick={handleLogout}
              title="Sign Out"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
