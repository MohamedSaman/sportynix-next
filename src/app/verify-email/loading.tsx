import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function VerifyEmailLoading() {
  return (
    <>
      <Navbar />
      <main className="bg-[#0F172A] pt-20 min-h-screen">
        <section className="py-16 lg:py-24">
          <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl glass border border-white/10 p-8 sm:p-12 text-center">
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full ring-1 ring-white/10 bg-white/5">
                <svg
                  className="h-10 w-10 animate-spin text-[var(--brand-primary)]"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <circle
                    className="opacity-20"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-80"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                  />
                </svg>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-white mb-3">
                Verifying your email
              </h1>
              <p className="text-gray-400 text-base sm:text-lg leading-relaxed">
                Hang tight while we confirm your verification link.
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
