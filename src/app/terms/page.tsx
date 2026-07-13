import type { Metadata } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import MarkdownLegalPage from "@/components/legal/MarkdownLegalPage";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Sportynix Terms of Service covering bookings, payments, QR confirmations, refunds, venue conduct, and account use.",
  alternates: {
    canonical: "https://sportynix.com/terms",
  },
};

export default function TermsPage() {
  const markdown = readFileSync(
    join(process.cwd(), "docs", "Sportynix_Terms_of_Service_Final.md"),
    "utf8",
  );

  return (
    <MarkdownLegalPage
      markdown={markdown}
      relatedLinks={[
        { label: "Privacy Policy", href: "/privacy" },
        { label: "Refund Policy", href: "/refund-policy" },
        { label: "Cookie Policy", href: "/cookies" },
      ]}
    />
  );
}
