import type { Metadata } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import MarkdownLegalPage from "@/components/legal/MarkdownLegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Sportynix privacy policy covering user information, payments, bookings, security, retention, and user rights.",
  alternates: {
    canonical: "https://sportynix.com/privacy",
  },
};

export default function PrivacyPage() {
  const markdown = readFileSync(
    join(process.cwd(), "docs", "Sportynix_Privacy_Policy_Final.md"),
    "utf8",
  );

  return (
    <MarkdownLegalPage
      markdown={markdown}
      relatedLinks={[
        { label: "Terms of Service", href: "/terms" },
        { label: "Refund Policy", href: "/refund-policy" },
        { label: "Delete Account", href: "/delete-account" },
      ]}
    />
  );
}
