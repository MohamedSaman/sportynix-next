"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import BottomNav from "@/components/layout/BottomNav";
import "../webapp-shell.css";
import "../webapp.css";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace(`/auth/sign-in?next=${encodeURIComponent(pathname)}`);
    }
  }, [isAuthenticated, isLoading, pathname, router]);

  if (isLoading) {
    return (
      <div className="sx-app layout-loading-screen">
        <div className="spinner spinner-lg"></div>
        <p className="loading-text animate-pulse">Loading Sportynix...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // Prevents flashing content while redirecting
  }

  return (
    <div className="sx-app main-layout-wrapper">
      <Header />

      <div className="main-layout-body">
        <Sidebar />

        <main className="main-layout-content">
          <div className="content-container">
            {children}
          </div>
        </main>
      </div>

      <BottomNav />
    </div>
  );
}
