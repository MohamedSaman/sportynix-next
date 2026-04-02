"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function DeleteAccountPage() {
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/delete-account", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, reason }),
      });

      if (!response.ok) {
        throw new Error("Failed to send request. Please try again later.");
      }

      setSubmitted(true);
      setEmail("");
      setReason("");
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "An unknown error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="bg-[#0F172A] pt-20 min-h-screen">
        <article className="py-16 lg:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <span className="text-[var(--brand-primary)] text-sm font-medium">
                Data Privacy & Security
              </span>
              <h1 className="text-4xl sm:text-5xl font-bold mt-4 mb-4 text-white">
                Delete Account & Data
              </h1>
              
              <p className="text-gray-400 text-xl leading-relaxed mb-10">
                We respect your privacy and your right to control your data. Use the form below to request the complete deletion of your Sportynix account and all associated data.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                <div className="space-y-8">
                  <div className="p-6 rounded-2xl bg-[var(--brand-primary)]/10 border border-[var(--brand-primary)]/20">
                    <h3 className="text-xl font-bold text-white mb-3">What happens next?</h3>
                    <ul className="space-y-3 text-gray-300 list-disc list-inside">
                      <li>Your account profile will be permanently deleted.</li>
                      <li>It will take 7 days to fully process the deletion.</li>
                      <li>Any active subscriptions will be automatically canceled.</li>
                      <li>Booking history and personal data will be removed.</li>
                      <li>This action is irreversible.</li>
                    </ul>
                  </div>

                  <div className="p-6 rounded-2xl glass border-l-4 border-red-500">
                    <p className="text-gray-300">
                      <strong className="text-white">Note:</strong> If you change your mind within 7 days, please contact us carefully. Once the process is complete, you cannot recover your account.
                    </p>
                  </div>
                </div>

                <div className="bg-white/5 rounded-2xl p-6 sm:p-8 border border-white/10">
                  {submitted ? (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="text-center py-8"
                    >
                      <div className="w-16 h-16 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <h3 className="text-2xl font-bold text-white mb-2">Request Received</h3>
                      <p className="text-gray-400">
                        We have received your account deletion request. We will process your request and your account will be deleted within 7 days.
                      </p>
                      <button 
                        onClick={() => setSubmitted(false)}
                        className="mt-6 text-[var(--brand-primary)] hover:underline text-sm"
                      >
                        Send another request
                      </button>
                    </motion.div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-6">
                      {error && (
                        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-sm">
                          {error}
                        </div>
                      )}
                      <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
                          Registered Login Email <span className="text-red-500">*</span>
                          <span className="block text-xs text-gray-500 font-normal mt-1">
                            Please enter the email address you use to log in to the Sportynix app.
                          </span>
                        </label>
                        <input
                          type="email"
                          id="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-[var(--brand-primary)] focus:ring-1 focus:ring-[var(--brand-primary)] transition-colors"
                          placeholder="your-app-login@email.com"
                        />
                      </div>

                      <div>
                        <label htmlFor="reason" className="block text-sm font-medium text-gray-300 mb-2">
                          Reason for Deleting Account <span className="text-red-500">*</span>
                        </label>
                        <select
                          id="reason"
                          required
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-[var(--brand-primary)] focus:ring-1 focus:ring-[var(--brand-primary)] transition-colors"
                        >
                          <option value="" disabled className="bg-[#0F172A]">Select a reason</option>
                          <option value="No longer use the app" className="bg-[#0F172A]">No longer use the app</option>
                          <option value="Privacy concerns" className="bg-[#0F172A]">Privacy concerns</option>
                          <option value="Technical issues" className="bg-[#0F172A]">Technical issues</option>
                          <option value="Switching to another platform" className="bg-[#0F172A]">Switching to another platform</option>
                          <option value="Other" className="bg-[#0F172A]">Other</option>
                        </select>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className={`w-full py-4 px-6 rounded-xl text-white font-semibold transition-all flex items-center justify-center space-x-2 ${
                          isSubmitting 
                            ? "bg-red-600/50 cursor-not-allowed" 
                            : "bg-red-600 hover:bg-red-700 active:scale-[0.98]"
                        }`}
                      >
                        {isSubmitting ? (
                          <>
                            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <span>Sending...</span>
                          </>
                        ) : (
                          <span>Submit Deletion Request</span>
                        )}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
