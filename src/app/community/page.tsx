import CommunityClient from "./CommunityClient";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Community",
  description: "Join the Sportynix community. Connect with athletes, participate in challenges, and share your sports journey.",
  alternates: {
    canonical: "https://sportynix.com/community",
  },
};

export default function Page() {
  return <CommunityClient />;
}
