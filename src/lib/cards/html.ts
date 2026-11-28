const ALLOWED_TAGS = new Set([
  "p",
  "ul",
  "ol",
  "li",
  "em",
  "strong",
  "br",
  "i",
  "b",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "caption",
]);

/** Keep a small set of tags and drop every attribute. */
export function sanitizeCardHtml(html: string): string {
  const withoutComments = html.replace(/<!--[\s\S]*?-->/g, "");
  return withoutComments.replace(/<\/?([a-zA-Z0-9]+)(\s[^>]*)?>/g, (match, rawTag: string) => {
    const tag = rawTag.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) {
      return "";
    }
    if (tag === "br") {
      return "<br>";
    }
    if (tag === "b") {
      return match.startsWith("</") ? "</strong>" : "<strong>";
    }
    if (tag === "i") {
      return match.startsWith("</") ? "</em>" : "<em>";
    }
    return match.startsWith("</") ? `</${tag}>` : `<${tag}>`;
  });
}

export function escapeHtml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function inlineMarkdown(value: string): string {
  const escaped = escapeHtml(value);
  return escaped
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");
}

/** Custom card text is written as Markdown. Output is already sanitized. */
export function markdownToCardHtml(markdown: string): string {
  const lines = markdown.replaceAll("\r\n", "\n").split("\n");
  const blocks: string[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    blocks.push(`<p>${inlineMarkdown(paragraph.join(" "))}</p>`);
    paragraph = [];
  };
  const flushList = () => {
    if (list.length === 0) return;
    blocks.push(`<ul>${list.map((item) => `<li>${inlineMarkdown(item)}</li>`).join("")}</ul>`);
    list = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ") || trimmed.startsWith("• ")) {
      flushParagraph();
      const item = trimmed.startsWith("• ") ? trimmed.slice(2).trim() : trimmed.slice(2).trim();
      list.push(item);
      continue;
    }
    flushList();
    paragraph.push(trimmed);
  }
  flushParagraph();
  flushList();
  return sanitizeCardHtml(blocks.join(""));
}

export type RichEntry = {
  name: string;
  text: string;
};

export type RichTable = {
  name: string;
  columns: string[];
  rows: string[][];
  note?: string;
};

export type RichVariant = {
  name: string;
  detail: string;
};

export type StructuredText = {
  description: string;
  entries?: readonly RichEntry[];
  tables?: readonly RichTable[];
  variants?: readonly RichVariant[];
  variantsLabel?: string;
};

function paragraphs(text: string): string {
  return markdownToCardHtml(text);
}

function tableHtml(table: RichTable): string {
  const width = Math.max(table.columns.length, ...table.rows.map((row) => row.length), 0);
  const named = table.columns.some((column) => column.trim().length > 0);
  const head = named
    ? `<thead><tr>${Array.from({ length: width }, (_, index) => `<th>${escapeHtml(table.columns[index] ?? "")}</th>`).join("")}</tr></thead>`
    : "";
  const body = table.rows
    .map((row) => {
      const cells = Array.from({ length: width }, (_, index) => row[index] ?? "");
      return `<tr>${cells.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`;
    })
    .join("");
  const caption = table.name.trim() ? `<caption>${escapeHtml(table.name.trim())}</caption>` : "";
  const note = table.note?.trim() ? `<p>${escapeHtml(table.note.trim())}</p>` : "";
  return `<table>${caption}${head}<tbody>${body}</tbody></table>${note}`;
}

/** Turn plain SRD text, named entries, tables, and variants into card HTML. */
export function structuredTextToHtml(source: StructuredText): string {
  const blocks: string[] = [];
  if (source.description.trim()) blocks.push(paragraphs(source.description));
  for (const entry of source.entries ?? []) {
    const name = entry.name.trim();
    if (name) blocks.push(`<p><strong>${escapeHtml(name)}</strong></p>`);
    if (entry.text.trim()) blocks.push(paragraphs(entry.text));
  }
  for (const table of source.tables ?? []) {
    if (table.rows.length === 0 && table.columns.length === 0) continue;
    blocks.push(tableHtml(table));
  }
  const variants = (source.variants ?? []).filter((variant) => variant.name.trim());
  if (variants.length > 0) {
    const label = source.variantsLabel?.trim();
    if (label) blocks.push(`<p><strong>${escapeHtml(label)}</strong></p>`);
    blocks.push(
      `<ul>${variants
        .map((variant) => {
          const detail = variant.detail.trim();
          const text = detail ? `${variant.name.trim()} (${detail})` : variant.name.trim();
          return `<li>${escapeHtml(text)}</li>`;
        })
        .join("")}</ul>`,
    );
  }
  return sanitizeCardHtml(blocks.join(""));
}

export function splitHtmlBlocks(html: string): string[] {
  const blocks: string[] = [];
  const pattern =
    /<table\b[^>]*>[\s\S]*?<\/table>|<(p|ul|ol|li)\b[^>]*>[\s\S]*?<\/\1>|<br\s*\/?\s*>/gi;
  let last = 0;
  for (const match of html.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) {
      const between = html.slice(last, index).trim();
      if (between) blocks.push(between);
    }
    blocks.push(match[0]);
    last = index + match[0].length;
  }
  const tail = html.slice(last).trim();
  if (tail) blocks.push(tail);
  if (blocks.length === 0 && html.trim()) {
    return [html];
  }
  return blocks;
}
