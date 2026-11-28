import type { FlowLine } from "./lines.ts";
import { entryBlocks, joinParts, paragraphs, parenDepth, uniqueId, type Entry } from "./text.ts";

export type FeatRecord = {
  id: string;
  name: string;
  category: "Origin" | "General" | "Fighting Style" | "Epic Boon";
  prerequisite: string;
  repeatable: boolean;
  description: string;
  benefits: Entry[];
};

const CATEGORY_HEAD = /^(Origin|General|Fighting Style|Epic Boon) Feats$/;
const CATEGORY_LINE = /^(Origin|General|Fighting Style|Epic Boon) Feat\b/;

function categoryOf(text: string): FeatRecord["category"] | null {
  if (text.startsWith("Origin")) return "Origin";
  if (text.startsWith("General")) return "General";
  if (text.startsWith("Fighting Style")) return "Fighting Style";
  if (text.startsWith("Epic Boon")) return "Epic Boon";
  return null;
}

export function parseFeats(lines: FlowLine[]): { feats: FeatRecord[]; problems: string[] } {
  const problems: string[] = [];
  const feats: FeatRecord[] = [];
  const used = new Set<string>();
  let category: FeatRecord["category"] | null = null;

  let index = 0;
  while (index < lines.length) {
    const line = lines[index]!;
    const head = CATEGORY_HEAD.exec(line.text);
    if (head) {
      category = categoryOf(head[1]!);
      index += 1;
      continue;
    }
    if (line.role !== "name") {
      index += 1;
      continue;
    }
    const name = line.text.trim();
    index += 1;
    const categoryParts: string[] = [];
    while (index < lines.length && lines[index]?.role === "body" && categoryParts.length < 4) {
      const next = lines[index]!;
      const joined = joinParts([...categoryParts, next.text]);
      const started =
        CATEGORY_LINE.test(categoryParts[0] ?? next.text) || CATEGORY_LINE.test(joined);
      if (!started && categoryParts.length === 0) break;
      categoryParts.push(next.text);
      index += 1;
      if (CATEGORY_LINE.test(joined) && parenDepth(joined) <= 0 && !joined.endsWith(",")) break;
    }
    const categoryText = joinParts(categoryParts);
    const fromLine = categoryOf(categoryText);
    const featCategory = fromLine ?? category;
    const prereq = /Prerequisite:\s*([^)]*)/.exec(categoryText);
    const body: FlowLine[] = [];
    while (
      index < lines.length &&
      lines[index]?.role !== "name" &&
      !CATEGORY_HEAD.test(lines[index]?.text ?? "")
    ) {
      const next = lines[index]!;
      if (next.role === "body" || next.role === "small") body.push(next);
      index += 1;
    }
    if (!featCategory) {
      problems.push(`feat category missing: ${name}`);
      continue;
    }
    const built = entryBlocks(paragraphs(body));
    const repeat = built.entries.find((entry) => entry.name === "Repeatable");
    feats.push({
      id: uniqueId(name, used),
      name,
      category: featCategory,
      prerequisite: prereq?.[1]?.trim() ?? "",
      repeatable: Boolean(repeat),
      description: built.description,
      benefits: built.entries.filter((entry) => entry.name !== "Repeatable"),
    });
  }
  return { feats, problems };
}
