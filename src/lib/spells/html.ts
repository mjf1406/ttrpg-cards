const ALLOWED_TAGS = new Set(["p", "ul", "ol", "li", "em", "strong", "br", "i", "b"]);

/** Keep a small set of tags and drop every attribute. */
export function sanitizeSpellHtml(html: string): string {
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

function escapeHtml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function inlineMarkdown(value: string): string {
  const escaped = escapeHtml(value);
  return escaped
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");
}

/** Custom spells are written as Markdown. Output is already sanitized. */
export function markdownToSpellHtml(markdown: string): string {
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
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      flushParagraph();
      list.push(trimmed.slice(2).trim());
      continue;
    }
    flushList();
    paragraph.push(trimmed);
  }
  flushParagraph();
  flushList();
  return sanitizeSpellHtml(blocks.join(""));
}

export function splitHtmlBlocks(html: string): string[] {
  const blocks: string[] = [];
  const pattern = /<(p|ul|ol|li)\b[^>]*>[\s\S]*?<\/\1>|<br\s*\/?\s*>/gi;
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
