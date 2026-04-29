import BlogClient from "./BlogClient";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Blog",
  description: "Read the latest news, tips, and stories about indoor sports venue booking, league management, and community building.",
  alternates: {
    canonical: "https://sportynix.com/blog",
  },
};

export default function Page() {
  return <BlogClient />;
}
