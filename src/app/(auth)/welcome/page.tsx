"use client";

import React from "react";
import Link from "next/link";
import { Trophy, Calendar, Users, MessageSquare } from "lucide-react";

export default function WelcomePage() {
  return (
    <div className="welcome-container">
      <div className="welcome-card animate-fade-in-up">
        {/* Brand Header */}
        <div className="welcome-brand">
          <div className="logo-badge">S</div>
          <h1>Sportynix</h1>
          <p className="subtitle">Play. Manage. Connect.</p>
        </div>

        {/* Catchy Description */}
        <div className="welcome-intro">
          <p>
            The ultimate sports management platform. Join leagues, score matches in real-time,
            book venues, form teams, and challenge rivals.
          </p>
        </div>

        {/* Feature Grid */}
        <div className="features-grid">
          <div className="feature-item">
            <div className="feature-icon bg-green">
              <Trophy size={18} />
            </div>
            <div>
              <h3>Leagues & Live Scoring</h3>
              <p>Host tournaments and score matches ball-by-ball</p>
            </div>
          </div>

          <div className="feature-item">
            <div className="feature-icon bg-blue">
              <Calendar size={18} />
            </div>
            <div>
              <h3>Easy Venue Bookings</h3>
              <p>Find and book courts, pitches, or venues instantly</p>
            </div>
          </div>

          <div className="feature-item">
            <div className="feature-icon bg-purple">
              <Users size={18} />
            </div>
            <div>
              <h3>Teams & Challenges</h3>
              <p>Form your squad, manage members, and challenge others</p>
            </div>
          </div>

          <div className="feature-item">
            <div className="feature-icon bg-yellow">
              <MessageSquare size={18} />
            </div>
            <div>
              <h3>Real-time Messaging</h3>
              <p>Chat with teammates, league hosts, and opponents</p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="action-buttons">
          <Link href="/signin" className="btn btn-primary btn-full btn-lg">
            Sign In
          </Link>
          <Link href="/signup" className="btn btn-secondary btn-full btn-lg">
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
}
