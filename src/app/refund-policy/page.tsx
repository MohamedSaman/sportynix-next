import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
import { legalContact, refundSections } from "@/data/legalContent";

export const metadata: Metadata = {
  title: "Refund and Cancellation Policy",
  description:
    "Sportynix refund and cancellation policy for customer cancellations, venue cancellations, duplicate charges, refunds, and disputes.",
  alternates: {
    canonical: "https://sportynix.com/refund-policy",
  },
};

export default function RefundPolicyPage() {
  return (
    <LegalPage
      eyebrow="Effective Date: 17 June 2026"
      title="Refund and Cancellation Policy"
      intro="This policy applies to bookings and payments made through Sportynix. It explains how cancellations, venue-side issues, duplicate charges, refund timing, and disputes are handled for Sportynix users."
      sections={refundSections}
      contactTitle="Support and Refund Requests"
      contactLines={[
        ...legalContact.slice(0, 6),
        "Refund request page: https://sportynix.com/refund-request",
        "Support and refund requests: support@sportynix.com",
      ]}
      relatedLinks={[
        { label: "Terms of Service", href: "/terms" },
        { label: "Privacy Policy", href: "/privacy" },
        { label: "Submit Refund Request", href: "/refund-request" },
      ]}
    />
  );
}
