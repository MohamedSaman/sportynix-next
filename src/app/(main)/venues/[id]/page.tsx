"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { 
  Star, MapPin, Phone, Mail, Globe, Clock, Ban, 
  Navigation, Map, CheckCircle2, ArrowRight, Heart, 
  Send, Trash2, Edit2, X, ChevronLeft, ChevronRight, MessageSquare 
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { fetchWithAuth } from "@/lib/api";
import { baseUrl } from "@/lib/config";

interface Sport {
  id: number;
  name: string;
  price: number;
  image: string;
  average_rating?: number;
  reviews_count?: number;
  facilities?: Array<{ name: string; icon?: string }>;
}

interface VenueDetailsData {
  id: number;
  name: string;
  address: string;
  rating: number;
  reviews: number;
  description?: string;
  contact_number?: string;
  email_address?: string;
  website?: string;
  image_url?: string;
  imageUrl?: string;
  gallery_images?: Array<{ image_url: string }>;
  galleryImages?: string[];
  prices?: string[];
  amenities?: string[];
  county?: string;
  postal_code?: string;
  opening_hours?: Record<string, any>;
  sports?: Sport[];
}

interface Review {
  id: number;
  user: {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
    profile_picture?: string;
  };
  rating: number;
  comment: string;
  created_at: string;
  review_photos?: Array<{ image_url: string }>;
}

export default function VenueDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { token, user } = useAuth();
  const id = params?.id;

  const [venue, setVenue] = useState<VenueDetailsData | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [activeTab, setActiveTab] = useState<"sports" | "gallery" | "info">("sports");
  
  // Favorites State
  const [isFavorited, setIsFavorited] = useState(false);
  const [favoriteId, setFavoriteId] = useState<number | null>(null);
  
  // Review submission state
  const [userReview, setUserReview] = useState<Review | null>(null);
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<number | null>(null);

  // Gallery slider / lightbox state
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  
  // Loading & error states
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchVenueDetails = async () => {
    if (!id) return;
    try {
      setIsLoading(true);
      const response = await fetchWithAuth(`${baseUrl}/api/venues/${id}/`);
      if (response.ok) {
        const data = await response.json();
        setVenue(data);
      } else {
        setError(`Failed to load venue details. Status: ${response.status}`);
      }
    } catch (err) {
      console.error("Error fetching venue details:", err);
      setError("An error occurred while loading venue details.");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchVenueReviews = async () => {
    if (!id) return;
    try {
      const response = await fetchWithAuth(`${baseUrl}/api/venues/${id}/reviews/`);
      if (response.ok) {
        const data = await response.json();
        const results = data.results || data;
        setReviews(results);
        
        // Find if current user has already submitted a review
        if (user) {
          const existingReview = results.find((r: any) => r.user?.id === user.id);
          if (existingReview) {
            setUserReview(existingReview);
            setRatingInput(existingReview.rating);
            setCommentInput(existingReview.comment);
          } else {
            setUserReview(null);
          }
        }
      }
    } catch (err) {
      console.error("Error fetching reviews:", err);
    }
  };

  const fetchFavoriteStatus = async () => {
    if (!token || !id) return;
    try {
      const response = await fetchWithAuth(`${baseUrl}/api/favorites/`);
      if (response.ok) {
        const data = await response.json();
        const favorites = data.results || data;
        const fav = favorites.find(
          (f: any) => f.type === "venue" && f.venue?.id === Number(id)
        );
        if (fav) {
          setIsFavorited(true);
          setFavoriteId(fav.id);
        } else {
          setIsFavorited(false);
          setFavoriteId(null);
        }
      }
    } catch (err) {
      console.error("Error fetching favorite status:", err);
    }
  };

  useEffect(() => {
    if (id) {
      fetchVenueDetails();
      fetchVenueReviews();
      fetchFavoriteStatus();
    }
  }, [id, token]);

  const handleToggleFavorite = async () => {
    if (!token) {
      router.push("/signin");
      return;
    }

    try {
      if (isFavorited && favoriteId) {
        const response = await fetchWithAuth(`${baseUrl}/api/favorites/${favoriteId}/`, {
          method: "DELETE",
        });
        if (response.ok) {
          setIsFavorited(false);
          setFavoriteId(null);
        }
      } else {
        const response = await fetchWithAuth(`${baseUrl}/api/favorites/`, {
          method: "POST",
          body: JSON.stringify({
            type: "venue",
            venue_id: Number(id),
          }),
        });
        if (response.ok) {
          const data = await response.json();
          setIsFavorited(true);
          setFavoriteId(data.id);
        }
      }
    } catch (err) {
      console.error("Error toggling favorite:", err);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      router.push("/signin");
      return;
    }

    setIsSubmittingReview(true);
    try {
      const isEditing = !!editingReviewId;
      const url = isEditing
        ? `${baseUrl}/api/venues/${id}/reviews/${editingReviewId}/`
        : `${baseUrl}/api/venues/${id}/reviews/`;
      
      const method = isEditing ? "PUT" : "POST";

      const response = await fetchWithAuth(url, {
        method,
        body: JSON.stringify({
          rating: ratingInput,
          comment: commentInput,
        }),
      });

      if (response.ok) {
        setEditingReviewId(null);
        await fetchVenueReviews();
      } else {
        const errorData = await response.json().catch(() => ({}));
        alert(errorData.error || "Failed to submit review.");
      }
    } catch (err) {
      console.error("Error submitting review:", err);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    if (!confirm("Are you sure you want to delete your review?")) return;
    try {
      const response = await fetchWithAuth(`${baseUrl}/api/venues/${id}/reviews/${reviewId}/`, {
        method: "DELETE",
      });
      if (response.ok) {
        setUserReview(null);
        setCommentInput("");
        setRatingInput(5);
        setEditingReviewId(null);
        await fetchVenueReviews();
      }
    } catch (err) {
      console.error("Error deleting review:", err);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-gray-400 animate-pulse">Loading Venue details...</p>
      </div>
    );
  }

  if (error || !venue) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center gap-4">
        <Ban className="w-16 h-16 text-red-500" />
        <p className="text-gray-200 text-lg font-semibold">{error || "Venue not found"}</p>
        <Link href="/dashboard" className="px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg transition">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  // Normalize images
  const gallery: string[] = venue.gallery_images?.map((img) => img.image_url) ||
    venue.galleryImages ||
    [venue.image_url || venue.imageUrl || "https://images.unsplash.com/photo-1541252260730-0412e8e2108e?auto=format&fit=crop&w=800&q=80"];

  const mainImage = venue.image_url || venue.imageUrl || gallery[0];

  return (
    <div className="venue-details-container space-y-6 max-w-6xl mx-auto px-4 py-6">
      
      {/* Breadcrumb / Back button */}
      <div className="flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center text-gray-400 hover:text-green-500 transition-colors gap-2 text-sm font-medium">
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Discovery</span>
        </Link>
      </div>

      {/* Main Cover Section */}
      <div className="relative rounded-2xl overflow-hidden glass border border-zinc-800 shadow-2xl h-[280px] md:h-[400px]">
        <img 
          src={mainImage} 
          alt={venue.name} 
          className="absolute inset-0 w-full h-full object-cover brightness-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent"></div>
        
        {/* Actions inside Image */}
        <div className="absolute top-4 right-4 flex gap-2">
          <button 
            onClick={handleToggleFavorite}
            className={`p-3 rounded-full border backdrop-blur-md transition-all duration-300 ${
              isFavorited 
                ? "bg-red-500/20 border-red-500/50 text-red-500" 
                : "bg-black/35 border-white/10 text-white hover:text-red-500 hover:bg-white/10"
            }`}
            title={isFavorited ? "Remove from Favorites" : "Add to Favorites"}
          >
            <Heart className="w-5 h-5" fill={isFavorited ? "currentColor" : "none"} />
          </button>
        </div>

        {/* Caption Info */}
        <div className="absolute bottom-6 left-6 right-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-2xl md:text-4xl font-extrabold text-white tracking-tight">{venue.name}</h1>
            <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-300">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-green-500" />
                <span>{venue.address}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                <span className="font-bold text-white">{venue.rating?.toFixed(1) || "0.0"}</span>
                <span className="text-zinc-400">({venue.reviews || 0} reviews)</span>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            {venue.prices && venue.prices[0] && (
              <div className="px-4 py-2 rounded-xl bg-green-500/20 border border-green-500/30 backdrop-blur-md">
                <span className="text-xs text-green-400 block font-semibold uppercase tracking-wider">Prices from</span>
                <span className="text-lg font-bold text-white">{venue.prices[0]}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-zinc-950 p-2 rounded-2xl border border-zinc-900 mb-6 shadow-inner">
        <div className="venue-tabs-container">
          <button 
            onClick={() => setActiveTab("sports")}
            className={`venue-tab-button ${activeTab === "sports" ? "active" : ""}`}
          >
            Sports ({venue.sports?.length || 0})
          </button>
          <button 
            onClick={() => setActiveTab("gallery")}
            className={`venue-tab-button ${activeTab === "gallery" ? "active" : ""}`}
          >
            Gallery ({gallery.length})
          </button>
          <button 
            onClick={() => setActiveTab("info")}
            className={`venue-tab-button ${activeTab === "info" ? "active" : ""}`}
          >
            Info & Reviews
          </button>
        </div>
        
        <div className="hidden md:flex items-center gap-2 text-xs text-zinc-500 font-semibold px-2">
          <span>Booking Status:</span>
          <span className="inline-block w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
          <span className="text-zinc-300 font-bold">Instantly Workable</span>
        </div>
      </div>

      {/* Tab Contents */}
      <div className="tab-contents-container">
        
        {/* SPORTS TAB */}
        {activeTab === "sports" && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-white">Choose Your Sport</h2>
            {venue.sports && venue.sports.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {venue.sports.map((sport) => (
                  <div key={sport.id} className="relative rounded-2xl overflow-hidden sport-card-premium flex flex-col sm:flex-row transition group">
                    <div className="w-full sm:w-1/3 h-48 sm:h-auto relative">
                      <img 
                        src={sport.image || "https://images.unsplash.com/photo-1541252260730-0412e8e2108e?auto=format&fit=crop&w=300&q=80"} 
                        alt={sport.name} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md border border-white/10 text-xs font-bold text-green-400">
                        Rs {sport.price}
                      </div>
                    </div>
                    
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                           <h3 className="text-lg font-bold text-white group-hover:text-green-500 transition-colors">{sport.name}</h3>
                           <div className="flex items-center gap-1">
                             <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                             <span className="text-sm font-bold text-white">{sport.average_rating?.toFixed(1) || "0.0"}</span>
                           </div>
                        </div>
                        <p className="text-xs text-zinc-400">({sport.reviews_count || 0} reviews)</p>
                        
                        {sport.facilities && sport.facilities.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {sport.facilities.slice(0, 3).map((fac, i) => (
                              <span key={i} className="text-[10px] bg-green-500/10 text-green-400 px-2 py-0.5 rounded border border-green-500/20 font-semibold uppercase">
                                {fac.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => router.push(`/booking?sportId=${sport.id}&venueId=${venue.id}`)}
                        className="w-full py-2.5 bg-green-600 hover:bg-green-500 text-white font-bold rounded-xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 text-sm neon-glow-green"
                      >
                        <span>Book Now</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 glass rounded-2xl border border-zinc-800">
                <p className="text-gray-400">No sports available at this venue.</p>
              </div>
            )}
          </div>
        )}

        {/* GALLERY TAB */}
        {activeTab === "gallery" && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-white">Photo Gallery</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {gallery.map((url, index) => (
                <div 
                  key={index}
                  onClick={() => setLightboxIndex(index)}
                  className="aspect-video rounded-xl overflow-hidden cursor-pointer border border-zinc-800 hover:border-green-500/50 transition relative group"
                >
                  <img src={url} alt={`Gallery ${index}`} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                    <span className="text-xs font-bold text-white bg-black/60 px-3 py-1.5 rounded-lg border border-white/10">Expand</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Lightbox Modal */}
            {lightboxIndex !== null && (
              <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4">
                <button 
                  onClick={() => setLightboxIndex(null)}
                  className="absolute top-6 right-6 p-2 rounded-full bg-zinc-900/80 border border-zinc-800 text-white hover:bg-zinc-800 transition"
                >
                  <X className="w-6 h-6" />
                </button>
                
                <button 
                  onClick={() => setLightboxIndex((prev) => (prev! === 0 ? gallery.length - 1 : prev! - 1))}
                  className="absolute left-4 p-3 rounded-full bg-zinc-900/80 border border-zinc-800 text-white hover:bg-zinc-800 transition"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>

                <div className="max-w-4xl max-h-[80vh] overflow-hidden rounded-xl">
                  <img src={gallery[lightboxIndex]} alt="Gallery Expanded" className="object-contain max-h-[80vh] w-full" />
                </div>

                <button 
                  onClick={() => setLightboxIndex((prev) => (prev! === gallery.length - 1 ? 0 : prev! + 1))}
                  className="absolute right-4 p-3 rounded-full bg-zinc-900/80 border border-zinc-800 text-white hover:bg-zinc-800 transition"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>

                <div className="absolute bottom-6 text-zinc-400 text-sm">
                  {lightboxIndex + 1} / {gallery.length}
                </div>
              </div>
            )}
          </div>
        )}

        {/* INFO & REVIEWS TAB */}
        {activeTab === "info" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Details Panel */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Description */}
              {venue.description && (
                <div className="glass p-6 rounded-2xl border border-zinc-800 space-y-3">
                  <h3 className="text-lg font-bold text-white">About the Venue</h3>
                  <p className="text-zinc-400 text-sm leading-relaxed whitespace-pre-wrap">{venue.description}</p>
                </div>
              )}

              {/* Opening Hours */}
              {venue.opening_hours && Object.keys(venue.opening_hours).length > 0 && (
                <div className="glass p-6 rounded-2xl border border-zinc-800 space-y-4">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Clock className="w-5 h-5 text-green-500" />
                    <span>Opening Hours</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"].map((day) => {
                      const hours = venue.opening_hours?.[day];
                      if (!hours) return null;
                      
                      const isToday = new Date().toLocaleDateString("en-US", { weekday: "long" }).toLowerCase() === day;
                      const isClosed = typeof hours === "string" 
                        ? hours.toLowerCase() === "closed"
                        : hours.closed || (!hours.open && !hours.close);

                      const displayTime = typeof hours === "string"
                        ? hours
                        : isClosed ? "Closed" : `${hours.open} - ${hours.close}`;

                      return (
                        <div 
                          key={day} 
                          className={`rounded-xl border ${
                            isToday 
                              ? "bg-green-500/10 border-green-500/30 text-green-400 font-bold" 
                              : "bg-zinc-900/50 border-zinc-800 text-zinc-300"
                          }`}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            padding: "12px 16px",
                            minHeight: "48px"
                          }}
                        >
                          <span className="text-sm capitalize">
                            {day} {isToday && "(Today)"}
                          </span>
                          <span className={`text-xs ${isClosed ? "text-red-500 font-bold" : ""}`}>
                            {displayTime}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Amenities */}
              {venue.amenities && venue.amenities.length > 0 && (
                <div className="glass p-6 rounded-2xl border border-zinc-800 space-y-4">
                  <h3 className="text-lg font-bold text-white">Amenities & Facilities</h3>
                  <div className="flex flex-wrap gap-2">
                    {venue.amenities.map((amenity, idx) => (
                      <div key={idx} className="flex items-center gap-2 bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-2">
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                        <span className="text-xs text-zinc-300 font-medium">{amenity}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Reviews Feed */}
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-green-500" />
                    <span>Reviews & Ratings ({reviews.length})</span>
                  </h3>
                </div>

                {/* Submit / Edit review form */}
                <form onSubmit={handleSubmitReview} className="glass p-5 rounded-2xl border border-zinc-800 space-y-4">
                  <h4 className="text-sm font-bold text-white">
                    {editingReviewId ? "Edit Your Review" : userReview ? "Your Review (Submitted)" : "Write a Review"}
                  </h4>
                  
                  {(!userReview || editingReviewId) ? (
                    <>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-gray-400 mr-2">Rating:</span>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            type="button"
                            key={star}
                            onClick={() => setRatingInput(star)}
                            className="p-1 text-yellow-500 hover:scale-110 transition"
                          >
                            <Star className="w-6 h-6" fill={star <= ratingInput ? "currentColor" : "none"} />
                          </button>
                        ))}
                      </div>
                      
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          value={commentInput}
                          onChange={(e) => setCommentInput(e.target.value)}
                          placeholder="Tell us about your experience..."
                          required
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-green-500"
                        ></textarea>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={isSubmittingReview}
                          className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition flex items-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{isSubmittingReview ? "Submitting..." : "Submit Review"}</span>
                        </button>
                        {editingReviewId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReviewId(null);
                              if (userReview) {
                                setCommentInput(userReview.comment);
                                setRatingInput(userReview.rating);
                              }
                            }}
                            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-xl text-xs transition"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex justify-between items-start">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star key={star} className="w-4 h-4 text-yellow-500" fill={star <= userReview.rating ? "currentColor" : "none"} />
                            ))}
                          </div>
                          <p className="text-zinc-300 text-sm italic">"{userReview.comment}"</p>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReviewId(userReview.id);
                              setCommentInput(userReview.comment);
                              setRatingInput(userReview.rating);
                            }}
                            className="p-2 bg-zinc-900 border border-zinc-800 rounded-lg text-gray-400 hover:text-green-500 hover:border-green-500/30 transition"
                            title="Edit Review"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(userReview.id)}
                            className="p-2 bg-zinc-900 border border-zinc-800 rounded-lg text-gray-400 hover:text-red-500 hover:border-red-500/30 transition"
                            title="Delete Review"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </form>

                {/* Other reviews list */}
                <div className="space-y-4">
                  {reviews.filter((r) => r.user?.id !== user?.id).length > 0 ? (
                    reviews
                      .filter((r) => r.user?.id !== user?.id)
                      .map((review) => (
                        <div key={review.id} className="review-card-premium p-5 rounded-2xl space-y-3">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center overflow-hidden">
                                {review.user?.profile_picture ? (
                                  <img src={review.user.profile_picture} alt={review.user.username} className="w-full h-full object-cover" />
                                ) : (
                                  <span className="text-xs font-bold text-gray-400 uppercase">{review.user?.first_name?.[0] || review.user?.username?.[0] || "?"}</span>
                                )}
                              </div>
                              <div>
                                <h5 className="text-xs font-bold text-white">{review.user?.first_name ? `${review.user.first_name} ${review.user.last_name}` : review.user?.username}</h5>
                                <span className="text-[10px] text-zinc-500">{new Date(review.created_at).toLocaleDateString()}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star key={star} className="w-3 h-3 text-yellow-500" fill={star <= review.rating ? "currentColor" : "none"} />
                              ))}
                            </div>
                          </div>
                          <p className="text-zinc-400 text-xs leading-relaxed">"{review.comment}"</p>
                        </div>
                      ))
                  ) : (
                    <div className="text-center py-6 text-zinc-500 text-xs">
                      No other player reviews yet. Be the first to leave feedback!
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Side Info Panel */}
            <div className="space-y-6">
              
              {/* Contact Panel */}
              <div className="glass p-5 rounded-2xl border border-zinc-800 space-y-4">
                <h3 className="text-sm font-bold text-white">Contact Info</h3>
                <div className="space-y-3 text-xs">
                  {venue.contact_number && (
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-500/10 text-green-400 rounded-lg">
                        <Phone className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-zinc-500 block text-[10px] uppercase font-semibold">Phone</span>
                        <a href={`tel:${venue.contact_number}`} className="text-zinc-300 hover:text-green-400 transition-colors font-medium">
                          {venue.contact_number}
                        </a>
                      </div>
                    </div>
                  )}

                  {venue.email_address && (
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-500/10 text-green-400 rounded-lg">
                        <Mail className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-zinc-500 block text-[10px] uppercase font-semibold">Email</span>
                        <a href={`mailto:${venue.email_address}`} className="text-zinc-300 hover:text-green-400 transition-colors font-medium">
                          {venue.email_address}
                        </a>
                      </div>
                    </div>
                  )}

                  {venue.website && (
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-500/10 text-green-400 rounded-lg">
                        <Globe className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-zinc-500 block text-[10px] uppercase font-semibold">Website</span>
                        <a href={venue.website.startsWith("http") ? venue.website : `http://${venue.website}`} target="_blank" rel="noopener noreferrer" className="text-zinc-300 hover:text-green-400 transition-colors font-medium truncate block max-w-[180px]">
                          {venue.website}
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Map Directions */}
              <div className="glass p-5 rounded-2xl border border-zinc-800 space-y-4">
                <h3 className="text-sm font-bold text-white">Location</h3>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                    <span className="text-xs text-zinc-400 leading-normal">{venue.address}</span>
                  </div>
                  <button
                    onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venue.name} ${venue.address}`)}`, "_blank")}
                    className="w-full py-2 bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-green-500 hover:border-green-500/30 transition text-xs font-bold rounded-xl flex items-center justify-center gap-2"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Open in Google Maps</span>
                  </button>
                </div>
              </div>

            </div>

          </div>
        )}

      </div>

    </div>
  );
}
