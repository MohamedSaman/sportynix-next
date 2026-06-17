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
      <main className="bg-[#0F172A] pt-20">
        <article className="py-16 lg:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <span className="text-sm font-medium text-[var(--brand-primary)]">
              {parsed.eyebrowLines.join(" | ")}
            </span>
            <h1 className="mt-4 text-4xl font-bold sm:text-5xl">{parsed.title}</h1>

            <div
              className="prose prose-invert mt-10 max-w-none prose-p:mb-0 prose-li:marker:text-[var(--brand-primary)]"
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
                      className="rounded-xl border border-white/10 bg-white/5 p-5 text-white transition-colors hover:border-[var(--brand-primary)]/40 hover:text-[var(--brand-primary)]"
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
