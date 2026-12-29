import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

type LegalItem = {
  title?: string;
  body?: string;
  bullets?: string[];
};

type LegalSection = {
  title: string;
  intro?: string;
  items?: LegalItem[];
  bullets?: string[];
};

type LegalPageProps = {
  eyebrow: string;
  title: string;
  intro: string;
  sections: LegalSection[];
  contactTitle?: string;
  contactLines?: string[];
  relatedLinks?: { label: string; href: string }[];
};

export default function LegalPage({
  eyebrow,
  title,
  intro,
  sections,
  contactTitle,
  contactLines,
  relatedLinks,
}: LegalPageProps) {
  return (
    <>
      <Navbar />
      <main className="theme-surface-3 theme-text-primary pt-20">
        <article className="py-16 lg:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div>
              <span className="text-sm font-medium text-[var(--brand-primary)]">
                {eyebrow}
              </span>
              <h1 className="mt-4 text-4xl font-bold sm:text-5xl">{title}</h1>

              <div className="mt-8 rounded-2xl border border-[var(--brand-primary)]/20 bg-[var(--brand-primary)]/10 p-6">
                <p className="theme-text-secondary text-lg leading-relaxed">{intro}</p>
              </div>

              <div className="prose prose-invert prose-lg mt-12 max-w-none">
                {sections.map((section) => (
                  <section key={section.title} className="mb-12">
                    <h2 className="mb-4 text-2xl font-bold">{section.title}</h2>

                    {section.intro ? (
                      <p className="theme-text-secondary">{section.intro}</p>
                    ) : null}

                    {section.bullets ? (
                      <ul className="theme-text-secondary ml-4 mt-4 list-disc space-y-2">
                        {section.bullets.map((bullet) => (
                          <li key={bullet}>{bullet}</li>
                        ))}
                      </ul>
                    ) : null}

                    {section.items?.map((item) => (
                      <div key={`${section.title}-${item.title ?? item.body}`} className="mt-5">
                        {item.title ? (
                          <p className="theme-text-primary font-semibold">{item.title}</p>
                        ) : null}

                        {item.body ? <p className="theme-text-secondary">{item.body}</p> : null}

                        {item.bullets ? (
                          <ul className="theme-text-secondary ml-4 mt-3 list-disc space-y-2">
                            {item.bullets.map((bullet) => (
                              <li key={bullet}>{bullet}</li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    ))}
                  </section>
                ))}

                {contactLines?.length ? (
                  <section className="mb-12">
                    <h2 className="mb-4 text-2xl font-bold">
                      {contactTitle ?? "Contact Information"}
                    </h2>
                    <div className="theme-border rounded-xl border p-6" style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 88%, transparent)" }}>
                      {contactLines.map((line) => (
                        <p key={line} className="theme-text-secondary">
                          {line.includes("support@sportynix.com") ? (
                            <>
                              {line.replace("support@sportynix.com", "")}
                              <a
                                href="mailto:support@sportynix.com"
                                className="text-[var(--brand-primary)] hover:underline"
                              >
                                support@sportynix.com
                              </a>
                            </>
                          ) : line.includes("privacy@sportynix.com") ? (
                            <>
                              {line.replace("privacy@sportynix.com", "")}
                              <a
                                href="mailto:privacy@sportynix.com"
                                className="text-[var(--brand-primary)] hover:underline"
                              >
                                privacy@sportynix.com
                              </a>
                            </>
                          ) : line.includes("info@sportynix.com") ? (
                            <>
                              {line.replace("info@sportynix.com", "")}
                              <a
                                href="mailto:info@sportynix.com"
                                className="text-[var(--brand-primary)] hover:underline"
                              >
                                info@sportynix.com
                              </a>
                            </>
                          ) : (
                            line
                          )}
                        </p>
                      ))}
                    </div>
                  </section>
                ) : null}

                {relatedLinks?.length ? (
                  <section>
                    <h2 className="mb-4 text-2xl font-bold">Related Legal Pages</h2>
                    <div className="grid gap-4 sm:grid-cols-3">
                      {relatedLinks.map((link) => (
                        <Link
                          key={link.href}
                          href={link.href}
                          className="theme-border theme-text-primary rounded-xl border p-5 no-underline transition-colors hover:border-[var(--brand-primary)]/40 hover:text-[var(--brand-primary)]"
                          style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 88%, transparent)" }}
                        >
                          {link.label}
                        </Link>
                      ))}
                    </div>
                  </section>
                ) : null}
              </div>
            </div>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
