"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  User, Mail, Phone, Calendar, Heart, Users, Star, 
  HelpCircle, Info, LogOut, ShieldCheck, ShieldAlert, ChevronRight 
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import Link from "next/link";

export default function ProfilePage() {
  const router = useRouter();
  const { user, logout, refreshUser, token } = useAuth();
  const [initialLoad, setInitialLoad] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        if (refreshUser) {
          await refreshUser();
        }
      } catch (err) {
        console.error("Error refreshing profile:", err);
      } finally {
        setInitialLoad(false);
      }
    };
    loadProfile();
  }, [token]);

  const handleLogoutClick = async () => {
    if (confirm("Are you sure you want to sign out of Sportynix?")) {
      try {
        await logout();
        router.push("/auth/sign-in");
      } catch (err) {
        console.error("Logout failed", err);
      }
    }
  };

  if (initialLoad && !user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-gray-400 animate-pulse">Loading Profile...</p>
      </div>
    );
  }

  const isPhoneVerified = !!user?.phone_verified_at;

  const menuItems = [
    { icon: ShieldCheck, title: "Cricket Board ID", subtitle: "Your NIC or Board ID, phone check and ID card", href: "/player-id" },
    { icon: Calendar, title: "Booking History", subtitle: "View and manage your venue slots", href: "/booking/history" },
    { icon: Heart, title: "Favourites", subtitle: "Your favorite venues and complexes", href: "/dashboard" },
    { icon: Users, title: "My Teams", subtitle: "Manage your squads and invites", href: "/teams" },
    { icon: Star, title: "Your Points Details", subtitle: `${user?.points || 0} points earned so far`, href: "/dashboard" },
    { icon: HelpCircle, title: "Support", subtitle: "Contact support and FAQs", href: "/help" },
    { icon: Info, title: "About Us", subtitle: "Learn more about Sportynix", href: "/about" },
  ];

  return (
    <div className="space-y-6 max-w-2xl mx-auto px-4 py-6">
      
      {/* Premium Profile Header Card */}
      <div className="relative rounded-3xl overflow-hidden glass border border-zinc-800 shadow-2xl p-6 md:p-8 flex flex-col md:flex-row items-center gap-6 bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950">
        
        {/* Avatar Ring */}
        <div className="relative group flex-shrink-0">
          <div className="w-28 h-28 rounded-full border-4 border-green-500/30 p-1 flex items-center justify-center overflow-hidden transition-all duration-300 group-hover:border-green-500/50 shadow-lg shadow-green-500/5">
            <div className="w-full h-full rounded-full overflow-hidden bg-zinc-800 border border-zinc-700 flex items-center justify-center text-3xl font-bold text-white uppercase select-none">
              {user?.profile_picture ? (
                <img src={user.profile_picture} alt={user.username} className="w-full h-full object-cover" />
              ) : (
                <span>{user?.first_name?.[0] || user?.username?.[0] || "U"}</span>
              )}
            </div>
          </div>
          
          {/* Active Status Badge */}
          <span className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-green-500 border-4 border-zinc-950 shadow-md animate-pulse"></span>
        </div>

        {/* User Info Details */}
        <div className="flex-1 text-center md:text-left space-y-2.5">
          <div className="space-y-1">
            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight leading-none">
              {user?.first_name && user?.last_name ? `${user.first_name} ${user.last_name}` : user?.username || "Player"}
            </h1>
            <p className="text-sm text-green-400 font-semibold tracking-wider">
              @{user?.username || "username"}
            </p>
          </div>

          {/* Email & Phone status tags */}
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-1">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-semibold">
              {isPhoneVerified ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
              <span>{isPhoneVerified ? "Phone verified" : "Phone not verified"}</span>
            </div>
            
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs font-semibold">
              <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
              <span>{user?.points || 0} Points</span>
            </div>
          </div>
        </div>

      </div>

      {/* Account Info Details Grid */}
      <div className="glass p-5 rounded-2xl border border-zinc-800 space-y-4 bg-zinc-950/20">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider">Account Information</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-zinc-900/40 border border-zinc-800/60">
            <Mail className="w-4 h-4 text-green-500 flex-shrink-0" />
            <div className="min-w-0">
              <span className="text-zinc-500 block text-[10px] uppercase font-semibold">Email Address</span>
              <span className="text-zinc-200 block truncate">{user?.email || "N/A"}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-zinc-900/40 border border-zinc-800/60">
            <Phone className="w-4 h-4 text-green-500 flex-shrink-0" />
            <div className="min-w-0">
              <span className="text-zinc-500 block text-[10px] uppercase font-semibold">Mobile Phone</span>
              <span className="text-zinc-200 block truncate">{user?.phone_number || "Unlinked / Add Phone"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Options Menu Grid */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider pl-1">Actions & Navigation</h3>
        
        <div className="rounded-2xl overflow-hidden border border-zinc-800 divide-y divide-zinc-800/60 shadow-xl bg-zinc-950/30">
          {menuItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Link 
                key={idx}
                href={item.href}
                className="flex items-center justify-between p-4 bg-zinc-900/20 hover:bg-zinc-900/60 transition group"
              >
                <div className="flex items-center gap-4">
                  <div className="p-2.5 rounded-xl bg-green-500/10 text-green-400 border border-green-500/20 group-hover:scale-105 group-hover:bg-green-500/20 group-hover:text-white transition duration-300">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <h4 className="text-sm font-bold text-white group-hover:text-green-500 transition-colors">{item.title}</h4>
                    <p className="text-xs text-zinc-400 mt-0.5">{item.subtitle}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-green-500 group-hover:translate-x-0.5 transition duration-300" />
              </Link>
            );
          })}
        </div>
      </div>

      {/* Logout Action Card */}
      <button 
        onClick={handleLogoutClick}
        className="w-full py-4 rounded-2xl border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 text-red-500 hover:text-red-400 transition-all duration-300 font-bold text-sm flex items-center justify-center gap-2 group shadow-lg shadow-red-950/5"
      >
        <LogOut className="w-4 h-4 group-hover:scale-110 transition-transform" />
        <span>Log Out Account</span>
      </button>

    </div>
  );
}
