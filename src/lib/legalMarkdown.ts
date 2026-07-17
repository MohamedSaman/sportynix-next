type ParsedLegalMarkdown = {
  title: string;
  eyebrowLines: string[];
  html: string;
};

function normalizeText(input: string) {
  return input
    .replace(/\r\n/g, "\n")
    .replace(/â€œ/g, '"')
    .replace(/â€/g, '"')
    .replace(/â€™/g, "'")
    .replace(/â€“/g, "-")
    .replace(/â€”/g, "-")
    .replace(/â†’/g, "->")
    .replace(/â¤ï¸/g, "love")
    .replace(/Childrenâ€™s/g, "Children's");
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderInline(text: string) {
  let value = escapeHtml(text.trim());

  value = value.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-[var(--brand-primary)] underline-offset-4 hover:underline">$1</a>',
  );

  value = value.replace(
    /\*\*(.+?)\*\*/g,
    "<strong class=\"theme-text-primary font-semibold\">$1</strong>",
  );

  return value;
}

function renderTable(lines: string[]) {
  const rows = lines
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) =>
      line
        .split("|")
        .map((cell) => cell.trim())
        .filter((cell) => cell.length > 0),
    )
    .filter((row) => row.length > 0);

  if (rows.length < 2) {
    return "";
  }

  const [header, ...body] = rows.filter(
    (row) => !row.every((cell) => /^:?-{3,}:?$/.test(cell)),
  );

  if (!header || body.length === 0) {
    return "";
  }

  const headHtml = header
    .map(
      (cell) =>
        `<th class="theme-border theme-text-primary border-b px-4 py-3 text-left font-semibold">${renderInline(
          cell,
        )}</th>`,
    )
    .join("");

  const bodyHtml = body
    .map(
      (row) =>
        `<tr>${row
          .map(
            (cell) =>
              `<td class="theme-border theme-text-secondary border-b px-4 py-3 align-top">${renderInline(
                cell,
              )}</td>`,
          )
          .join("")}</tr>`,
    )
    .join("");

  return `<div class="my-6 overflow-x-auto"><table class="w-full min-w-[640px] text-sm"><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`;
}

export function parseLegalMarkdown(markdown: string): ParsedLegalMarkdown {
  const normalized = normalizeText(markdown);
  const lines = normalized.split("\n");

  let index = 0;
  let title = "Legal";
  const eyebrowLines: string[] = [];

  while (index < lines.length && !lines[index].trim()) {
    index += 1;
  }

  if (index < lines.length && lines[index].startsWith("# ")) {
    title = lines[index].slice(2).trim();
    index += 1;
  }

  while (index < lines.length) {
    const line = lines[index].trim();

    if (!line) {
      index += 1;
      continue;
    }

    if (line.startsWith("**") && line.endsWith("**")) {
      eyebrowLines.push(line.replace(/\*\*/g, "").trim());
      index += 1;
      continue;
    }

    break;
  }

  const blocks: string[] = [];

  while (index < lines.length) {
    const line = lines[index].trim();

    if (!line) {
      index += 1;
      continue;
    }

    if (line.startsWith("## ")) {
      blocks.push(
        `<section class="mb-12"><h2 class="theme-text-primary mb-4 text-2xl font-bold">${renderInline(
          line.slice(3),
        )}</h2>`,
      );
      index += 1;
      continue;
    }

    if (line.startsWith("### ")) {
      blocks.push(
        `<h3 class="theme-text-primary mb-3 mt-6 text-xl font-semibold">${renderInline(
          line.slice(4),
        )}</h3>`,
      );
      index += 1;
      continue;
    }

    if (line.startsWith("- ")) {
      const items: string[] = [];
      while (index < lines.length && lines[index].trim().startsWith("- ")) {
        items.push(lines[index].trim().slice(2));
        index += 1;
      }

      blocks.push(
        `<ul class="theme-text-secondary mb-5 ml-5 list-disc space-y-2">${items
          .map((item) => `<li>${renderInline(item)}</li>`)
          .join("")}</ul>`,
      );
      continue;
    }

    if (
      line.includes("|") &&
      index + 1 < lines.length &&
      lines[index + 1].includes("|")
    ) {
      const tableLines: string[] = [];
      while (index < lines.length && lines[index].trim().includes("|")) {
        tableLines.push(lines[index]);
        index += 1;
      }

      blocks.push(renderTable(tableLines));
      continue;
    }

    const paragraphLines: string[] = [];
    while (index < lines.length) {
      const current = lines[index].trim();
      if (
        !current ||
        current.startsWith("## ") ||
        current.startsWith("### ") ||
        current.startsWith("- ") ||
        current.includes("|")
      ) {
        break;
      }
      paragraphLines.push(current);
      index += 1;
    }

    const paragraph = paragraphLines.join(" ");
    blocks.push(`<p class="theme-text-secondary mb-5 leading-8">${renderInline(paragraph)}</p>`);
  }

  let html = blocks.join("");
  html = html.replace(/<section class="mb-12">(?=<section class="mb-12">|$)/g, "");
  html = html.replace(/(<section class="mb-12">[\s\S]*?)(?=<section class="mb-12">|$)/g, "$1</section>");

  return { title, eyebrowLines, html };
}
