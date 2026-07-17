import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { parseLegalMarkdown } from "@/lib/legalMarkdown";

type MarkdownLegalPageProps = {
  markdown: string;
  relatedLinks?: { label: string; href: string }[];
};

export default function MarkdownLegalPage({
  markdown,
  relatedLinks,
}: MarkdownLegalPageProps) {
  const parsed = parseLegalMarkdown(markdown);

  return (
    <>
      <Navbar />
      <main className="theme-surface-3 theme-text-primary pt-20">
        <article className="py-16 lg:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <span className="text-sm font-medium text-[var(--brand-primary)]">
              {parsed.eyebrowLines.join(" | ")}
            </span>
            <h1 className="mt-4 text-4xl font-bold sm:text-5xl">{parsed.title}</h1>

            <div
              className="prose mt-10 max-w-none prose-p:mb-0 prose-li:marker:text-[var(--brand-primary)] theme-text-secondary"
              dangerouslySetInnerHTML={{ __html: parsed.html }}
            />

            {relatedLinks?.length ? (
              <section className="mt-12">
                <h2 className="mb-4 text-2xl font-bold">Related Legal Pages</h2>
                <div className="grid gap-4 sm:grid-cols-3">
                  {relatedLinks.map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      className="theme-border theme-text-primary rounded-xl border p-5 transition-colors hover:border-[var(--brand-primary)]/40 hover:text-[var(--brand-primary)]"
                      style={{ backgroundColor: "color-mix(in srgb, var(--surface-0) 88%, transparent)" }}
                    >
                      {link.label}
                    </a>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
