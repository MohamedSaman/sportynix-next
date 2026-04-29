import AboutClient from "./AboutClient";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn more about Sportynix, our mission, our story, and the team behind the indoor sports revolution.",
  alternates: {
    canonical: "https://sportynix.com/about",
  },
};

export default function Page() {
  return <AboutClient />;
}
