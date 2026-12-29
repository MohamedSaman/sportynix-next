"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CalendarDays, HelpCircle, IdCard, LogOut, Users } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/client";
import { Logo, Message, useAction } from "@/components/app/ui";

const LINKS = [
  { icon: IdCard, text: "Board ID", href: "/player-id" },
  { icon: Users, text: "Teams", href: "/teams" },
  { icon: CalendarDays, text: "My bookings", href: "/bookings" },
  { icon: Bell, text: "Notifications", href: "/notifications" },
  { icon: HelpCircle, text: "Help", href: "/help" },
];

export default function ProfilePage() {
  const router = useRouter();
  const { busy, note, run } = useAction();
  const { user, logout, refreshUser } = useAuth();
  // The phone number or photo may have changed in the mobile app
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on open
  useEffect(() => { refreshUser().catch(() => {}); }, []);
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.username || "";
  const signOut = async () => {
    if (!confirm("Log out?")) return;
    try { await logout(); } finally { router.push("/auth/sign-in"); }
  };

  return (
    <div className="wa">
      <section className="wa-profile">
        <Logo src={user?.profile_picture} name={name} />
        <h1>{name}</h1>
        <p className="muted">{user?.email}</p>
        {user?.phone_number && <p className="muted">{user.phone_number}</p>}
        <span className={`badge ${user?.phone_verified_at ? "badge-success" : "badge-warning"}`}>{user?.phone_verified_at ? "Phone verified" : "Phone not verified"}</span>
        {user && !user.email_verified_at && (
          <button type="button" className="btn btn-outline" style={{ marginTop: 12 }} disabled={busy} onClick={() => run(() => api("auth/email/resend-verification/", "POST", {}), "Link sent. Check your email and spam folder.")}>Verify email</button>
        )}
      </section>
      <Message note={note} />
      <nav className="wa-card wa-list wa-links" aria-label="Account">
        {LINKS.map(({ icon: Icon, text, href }) => (
          <Link key={href} href={href} className="wa-row"><Icon size={20} aria-hidden="true" /><span className="wa-name grow">{text}</span><span aria-hidden="true">›</span></Link>
        ))}
      </nav>
      <button type="button" className="btn btn-outline btn-full" onClick={signOut}><LogOut size={18} aria-hidden="true" />&nbsp;Log out</button>
    </div>
  );
}
