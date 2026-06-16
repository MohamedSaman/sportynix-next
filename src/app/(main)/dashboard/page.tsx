"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Trophy, Calendar, Users, Zap, Star, MapPin, 
  ChevronRight, Play, Award, Sparkles, MessageSquare 
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { fetchWithAuth } from "@/lib/api";
import { baseUrl } from "@/lib/config";

interface Venue {
  id: number;
  name: string;
  address: string;
  rating: number;
  reviews: number;
  imageUrl: string;
  prices: string[];
  sports: string[];
}

interface LiveMatch {
  id: number;
  sport: string;
  competitionName: string;
  team1: { name: string; logo: string; score: string; overs?: string };
  team2: { name: string; logo: string; score: string; overs?: string };
  status: string;
  message?: string;
}

export default function DashboardPage() {
  const { user } = useAuth();
  
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [featuredVenues, setFeaturedVenues] = useState<Venue[]>([]);
  const [liveMatches, setLiveMatches] = useState<LiveMatch[]>([]);
  
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(true);
  const [loadingVenues, setLoadingVenues] = useState(true);
  const [loadingMatches, setLoadingMatches] = useState(true);
  
  const [selectedSport, setSelectedSport] = useState("All");

  const sportsCategories = [
    { name: "All", emoji: "🔥" },
    { name: "Cricket", emoji: "🏏" },
    { name: "Football", emoji: "⚽" },
    { name: "Basketball", emoji: "🏀" },
    { name: "Badminton", emoji: "🏸" },
    { name: "Tennis", emoji: "🎾" },
  ];

  // Fetch announcements
  useEffect(() => {
    async function loadAnnouncements() {
      try {
        const response = await fetchWithAuth(`${baseUrl}/api/announcements/`);
        if (response.ok) {
          const data = await response.json();
          setAnnouncements(Array.isArray(data) ? data : data.results || []);
        }
      } catch (err) {
        console.error("Announcements error:", err);
      } finally {
        setLoadingAnnouncements(false);
      }
    }
    loadAnnouncements();
  }, []);

  // Fetch featured venues
  useEffect(() => {
    async function loadFeaturedVenues() {
      try {
        const response = await fetchWithAuth(`${baseUrl}/api/venues/discover/?featured=1&per_page=5`);
        if (response.ok) {
          const data = await response.json();
          const results = data.results || data || [];
          const formatted = results.map((venue: any) => ({
            id: venue.id,
            name: venue.name,
            address: venue.address || "",
            rating: venue.rating || 4.5,
            reviews: venue.reviews || 12,
            imageUrl: venue.image_url || "/venue-placeholder.jpg",
            prices: venue.sports?.map((s: any) => `Rs. ${s.price}`) || [],
            sports: venue.sports?.map((s: any) => s.name) || [],
          }));
          setFeaturedVenues(formatted);
        }
      } catch (err) {
        console.error("Venues error:", err);
      } finally {
        setLoadingVenues(false);
      }
    }
    loadFeaturedVenues();
  }, []);

  // Fetch live matches
  useEffect(() => {
    async function loadLiveMatches() {
      try {
        const response = await fetchWithAuth(`${baseUrl}/api/matches/?status=live&per_page=5`);
        if (response.ok) {
          const data = await response.json();
          const results = data.results || data || [];
          const formatted = results.map((match: any) => ({
            id: match.id || match.match_id,
            sport: match.sport_type || "cricket",
            competitionName: match.league_name || match.tournament_name || "Sportynix Match",
            team1: {
              name: match.team1?.name || "Team A",
              logo: match.team1?.logo || "",
              score: match.team1?.score || "0",
              overs: match.team1?.overs,
            },
            team2: {
              name: match.team2?.name || "Team B",
              logo: match.team2?.logo || "",
              score: match.team2?.score || "0",
              overs: match.team2?.overs,
            },
            status: match.status || "live",
            message: match.display_message || match.status_text || "",
          }));
          setLiveMatches(formatted);
        }
      } catch (err) {
        console.error("Matches error:", err);
      } finally {
        setLoadingMatches(false);
      }
    }
    loadLiveMatches();
  }, []);

  return (
    <div className="dashboard-wrapper">
      
      {/* 1. Welcome Greeting Section */}
      <section className="welcome-section">
        <div className="welcome-text-col">
          <div className="badge badge-success animate-pulse">
            <Sparkles size={12} />
            <span>Active Session</span>
          </div>
          <h1>Hello, {user?.first_name || user?.username || "Player"}!</h1>
          <p>Ready to dominate the pitch today? Check out live events and venues nearby.</p>
        </div>
        
        <div className="welcome-points-card">
          <div className="points-title">My Rank & Points</div>
          <div className="points-value">
            <Award size={20} className="award-icon" />
            <span>{user?.points || 0} PTS</span>
          </div>
          <p className="points-description">Participate in challenges to gain more points.</p>
        </div>
      </section>

      {/* 2. Quick Actions Section */}
      <section className="quick-actions-section">
        <h2>Quick Actions</h2>
        <div className="actions-grid">
          <Link href="/leagues/create" className="action-card bg-gradient-green">
            <Trophy size={28} />
            <div className="action-details">
              <h3>Create League</h3>
              <p>Host custom tournaments & leagues</p>
            </div>
            <ChevronRight size={18} className="chevron" />
          </Link>

          <Link href="/teams" className="action-card bg-gradient-blue">
            <Users size={28} />
            <div className="action-details">
              <h3>My Teams</h3>
              <p>Manage squad and invite players</p>
            </div>
            <ChevronRight size={18} className="chevron" />
          </Link>

          <Link href="/booking" className="action-card bg-gradient-purple">
            <Calendar size={28} />
            <div className="action-details">
              <h3>Book Venue</h3>
              <p>Book fields, courts & pitches</p>
            </div>
            <ChevronRight size={18} className="chevron" />
          </Link>

          <Link href="/challenges" className="action-card bg-gradient-yellow">
            <Zap size={28} />
            <div className="action-details">
              <h3>Challenges</h3>
              <p>Challenge rivals to competitive matches</p>
            </div>
            <ChevronRight size={18} className="chevron" />
          </Link>
        </div>
      </section>

      {/* 3. Live Matches Section */}
      <section className="live-matches-section">
        <div className="section-header">
          <h2>Live Matches</h2>
          <div className="live-pill">
            <span className="live-dot"></span>
            <span>REAL-TIME UPDATES</span>
          </div>
        </div>

        {loadingMatches ? (
          <div className="matches-skeleton-grid">
            <div className="skeleton-match-card skeleton"></div>
            <div className="skeleton-match-card skeleton"></div>
          </div>
        ) : liveMatches.length > 0 ? (
          <div className="matches-scroll-row">
            {liveMatches.map((match) => (
              <div key={match.id} className="live-match-card card">
                <div className="match-card-header">
                  <span className="sport-tag">{match.sport.toUpperCase()}</span>
                  <span className="competition-name">{match.competitionName}</span>
                </div>
                <div className="match-teams-display">
                  <div className="team-row">
                    <div className="team-identity">
                      <div className="team-logo-placeholder">
                        {match.team1.logo ? (
                          <img src={match.team1.logo} alt={match.team1.name} />
                        ) : (
                          match.team1.name[0]
                        )}
                      </div>
                      <span className="team-name">{match.team1.name}</span>
                    </div>
                    <div className="team-score-col">
                      <span className="team-score">{match.team1.score}</span>
                      {match.team1.overs && <span className="team-overs">({match.team1.overs})</span>}
                    </div>
                  </div>

                  <div className="team-row">
                    <div className="team-identity">
                      <div className="team-logo-placeholder">
                        {match.team2.logo ? (
                          <img src={match.team2.logo} alt={match.team2.name} />
                        ) : (
                          match.team2.name[0]
                        )}
                      </div>
                      <span className="team-name">{match.team2.name}</span>
                    </div>
                    <div className="team-score-col">
                      <span className="team-score">{match.team2.score}</span>
                      {match.team2.overs && <span className="team-overs">({match.team2.overs})</span>}
                    </div>
                  </div>
                </div>

                {match.message && (
                  <div className="match-status-msg">
                    <Play size={12} className="live-pulse" />
                    <span>{match.message}</span>
                  </div>
                )}
                
                <Link href={`/matches/${match.id}`} className="view-match-btn btn btn-outline btn-sm">
                  View Live Scoreboard
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-matches-card card">
            <Play size={32} />
            <p>No matches are currently live.</p>
            <Link href="/search" className="btn btn-secondary btn-sm">Explore Upcoming Matches</Link>
          </div>
        )}
      </section>

      {/* 4. Announcements Carousel Section */}
      {announcements.length > 0 && (
        <section className="announcements-section">
          <h2>Announcements</h2>
          <div className="announcements-carousel">
            {announcements.slice(0, 3).map((item) => (
              <div key={item.id} className="announcement-item-card card">
                <div className="announcement-badge">
                  {item.label || "NEWS"}
                </div>
                <h3>{item.title}</h3>
                <p>{item.short_description || item.subtitle || ""}</p>
                <div className="announcement-footer">
                  <span className="date-text">
                    {item.created_at ? new Date(item.created_at).toLocaleDateString() : ""}
                  </span>
                  <Link href={`/dashboard/announcements/${item.id}`} className="read-more-link">
                    Read Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. Sports Categories Selector */}
      <section className="sports-categories-section">
        <h2>Sports Categories</h2>
        <div className="categories-row">
          {sportsCategories.map((sport) => (
            <button
              key={sport.name}
              className={`category-pill-btn ${selectedSport === sport.name ? "active" : ""}`}
              onClick={() => setSelectedSport(sport.name)}
            >
              <span className="emoji">{sport.emoji}</span>
              <span>{sport.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 6. Discover Venues Section */}
      <section className="discover-venues-section">
        <div className="section-header">
          <h2>Featured Venues</h2>
          <Link href="/venues" className="view-all-link">
            <span>View All</span>
            <ChevronRight size={16} />
          </Link>
        </div>

        {loadingVenues ? (
          <div className="venues-skeleton-list">
            <div className="skeleton-venue-card skeleton"></div>
            <div className="skeleton-venue-card skeleton"></div>
          </div>
        ) : featuredVenues.length > 0 ? (
          <div className="venues-list">
            {featuredVenues
              .filter(v => selectedSport === "All" || v.sports.some(s => s.toLowerCase().includes(selectedSport.toLowerCase())))
              .map((venue) => (
                <Link key={venue.id} href={`/venues/${venue.id}`} className="venue-card-row card-interactive card">
                  <div className="venue-card-image-col">
                    <img src={venue.imageUrl} alt={venue.name} onError={(e) => { e.currentTarget.src = "https://images.unsplash.com/photo-1541252260730-0412e8e2108e?auto=format&fit=crop&w=400&q=80"; }} />
                    <div className="rating-tag">
                      <Star size={12} className="star-icon" />
                      <span>{venue.rating}</span>
                    </div>
                  </div>
                  
                  <div className="venue-card-details-col">
                    <h3>{venue.name}</h3>
                    <p className="address">
                      <MapPin size={14} />
                      <span>{venue.address}</span>
                    </p>
                    <div className="sports-tags-row">
                      {venue.sports.map((sportName) => (
                        <span key={sportName} className="badge badge-muted">{sportName}</span>
                      ))}
                    </div>
                    <div className="prices-row">
                      <span className="price-label">Starting from:</span>
                      <span className="price-val">{venue.prices[0] || "Rs. 1,000/hr"}</span>
                    </div>
                  </div>
                </Link>
              ))}
          </div>
        ) : (
          <div className="empty-venues-card card">
            <MapPin size={32} />
            <p>No featured venues found near you.</p>
          </div>
        )}
      </section>
    </div>
  );
}
