"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import DownloadSection from "./DownloadSection";
import { 
  Twitter, 
  Instagram, 
  Facebook, 
  Youtube, 
  Linkedin,
  Mail,
  MapPin,
  ArrowUpRight
} from "lucide-react";

const footerLinks = {
  product: [
    { name: "Features", href: "#features" },
    { name: "How it Works", href: "#how-it-works" },
    { name: "Download", href: "#download" }
  ],
  company: [
    { name: "About Us", href: "/about" },
    { name: "Blog", href: "/blog" },
    { name: "Press Kit", href: "/press" }
  ],
  support: [
    { name: "Help Center", href: "/help" },
    { name: "Contact Us", href: "/contact" },
    { name: "Refund Request", href: "/refund-request" },
    { name: "Community", href: "/community" },
    { name: "Status", href: "/status" }
  ],
  legal: [
    { name: "Privacy Policy", href: "/privacy" },
    { name: "Terms of Service", href: "/terms" },
    { name: "Refund Policy", href: "/refund-policy" },
    { name: "Cookie Policy", href: "/cookies" },
    { name: "GDPR", href: "/gdpr" },
    { name: "Delete Account", href: "/delete-account" }
  ]
};

const socialLinks = [
  { name: "Twitter", icon: Twitter, href: "https://twitter.com/sportynix" },
  { name: "Instagram", icon: Instagram, href: "https://instagram.com/sportynix" },
  { name: "Facebook", icon: Facebook, href: "https://facebook.com/sportynix" },
  { name: "YouTube", icon: Youtube, href: "https://youtube.com/sportynix" },
  { name: "LinkedIn", icon: Linkedin, href: "https://linkedin.com/company/webxkey" }
];

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative theme-surface-0 pt-20 pb-8 overflow-hidden">
      {/* Background Gradient */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-[var(--brand-primary)] opacity-[0.02] blur-[100px] rounded-full" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* CTA Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16 pb-16 border-b theme-border"
        >
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4">
            Ready to Book Your{" "}
            <span className="text-gradient">Court?</span>
          </h2>
          <p className="theme-text-secondary text-lg max-w-xl mx-auto mb-8">
            Download Sportynix to find nearby indoor venues, reserve slots instantly, and manage teams and leagues.
          </p>
          <div className="flex justify-center">
            <DownloadSection />
          </div>
        </motion.div>

        {/* Footer Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 mb-16">
          {/* Brand Column */}
          <div className="col-span-2 md:col-span-3 lg:col-span-2">
            <Link href="/" className="mb-6 inline-flex items-center gap-3">
              <Image
                src="/images/logo.png"
                alt="Sportynix Logo"
                width={56}
                height={56}
                className="h-12 w-12 rounded-xl"
              />
              <div className="min-w-0">
                <span className="theme-text-primary block text-2xl font-semibold tracking-tight">
                  Sportynix
                </span>
                <span className="theme-text-muted block text-[11px] uppercase tracking-[0.24em]">
                  Your Sportsworld
                </span>
              </div>
            </Link>
            <p className="theme-text-secondary text-sm leading-relaxed mb-6 max-w-xs">
              All-in-one indoor venue booking and league management platform for players and venue owners.
            </p>
            
            {/* Contact Info */}
            <div className="space-y-3">
              <a 
                href="mailto:hello@sportynix.com"
                className="flex items-center gap-2 text-sm theme-text-secondary hover:text-[var(--brand-primary)] transition-colors"
              >
                <Mail className="w-4 h-4" />
                info@sportynix.com
              </a>
              <p className="flex items-center gap-2 text-sm theme-text-secondary">
                <MapPin className="w-4 h-4" />
                <a href="https://maps.app.goo.gl/Z1hWRrjYroZtTDMBA" className="text-[var(--brand-primary)] hover:underline" target="_blank" rel="noopener noreferrer">Kalagedihena, Sri Lanka</a>
              </p>
            </div>

            {/* Social Links */}
            <div className="flex gap-3 mt-6">
              {socialLinks.map((social) => (
                <motion.a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.1, y: -2 }}
                  whileTap={{ scale: 0.9 }}
                  className="glass flex h-10 w-10 items-center justify-center rounded-lg theme-text-secondary transition-colors hover:border-[var(--brand-primary)]/30 hover:text-[var(--brand-primary)]"
                  aria-label={social.name}
                >
                  <social.icon className="w-5 h-5" />
                </motion.a>
              ))}
            </div>
          </div>

          {/* Links Columns */}
          <div>
            <h4 className="theme-text-primary font-semibold mb-4">Product</h4>
            <ul className="space-y-3">
              {footerLinks.product.map((link) => (
                <li key={link.name}>
                  <Link 
                    href={link.href}
                    className="text-sm theme-text-secondary hover:text-[var(--brand-primary)] transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="theme-text-primary font-semibold mb-4">Company</h4>
            <ul className="space-y-3">
              {footerLinks.company.map((link) => (
                <li key={link.name}>
                  <Link 
                    href={link.href}
                    className="text-sm theme-text-secondary hover:text-[var(--brand-primary)] transition-colors inline-flex items-center gap-1 group"
                  >
                    {link.name}
                    <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="theme-text-primary font-semibold mb-4">Support</h4>
            <ul className="space-y-3">
              {footerLinks.support.map((link) => (
                <li key={link.name}>
                  <Link 
                    href={link.href}
                    className="text-sm theme-text-secondary hover:text-[var(--brand-primary)] transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="theme-text-primary font-semibold mb-4">Legal</h4>
            <ul className="space-y-3">
              {footerLinks.legal.map((link) => (
                <li key={link.name}>
                  <Link 
                    href={link.href}
                    className="text-sm theme-text-secondary hover:text-[var(--brand-primary)] transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="theme-border border-t pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="theme-text-muted text-sm">
              © {currentYear} Sportynix. All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              <a
                href="https://admin.sportynix.com/register"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm font-medium text-[var(--brand-primary)] transition-colors hover:text-[var(--text-primary)]"
              >
                Register Your Sports Complex
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
              <span className="theme-text-muted text-sm">
                Made for Sri Lankan sports communities
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
