export type InlineNode =
  | { readonly type: "text"; text: string }
  | { readonly type: "bold"; readonly children: readonly InlineNode[] }
  | { readonly type: "link"; readonly href: string; readonly children: readonly InlineNode[] };

export type WatchBlock =
  | { readonly type: "heading"; readonly level: 1 | 2 | 3; readonly text: string; readonly id: string }
  | { readonly type: "paragraph"; readonly inlines: readonly InlineNode[] }
  | { readonly type: "list"; readonly ordered: boolean; readonly items: readonly (readonly InlineNode[])[]; readonly toc: boolean }
  | { readonly type: "table"; readonly headers: readonly (readonly InlineNode[])[]; readonly rows: readonly (readonly (readonly InlineNode[])[])[] }
  | { readonly type: "image"; readonly src: string; readonly alt: string; readonly priority: boolean };

export interface WatchFaqItem {
  readonly question: string;
  readonly answer: string;
}

const imagePattern = /^!\[([^\]]*)\]\(([^)]+)\)$/;

export function inlineText(nodes: readonly InlineNode[]): string {
  return nodes
    .map((node) => (node.type === "text" ? node.text : inlineText(node.children)))
    .join("");
}

export function slugifyHeading(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseInline(input: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let text = "";
  const flush = () => {
    if (!text) return;
    nodes.push({ type: "text", text });
    text = "";
  };

  for (let index = 0; index < input.length; ) {
    if (input.startsWith("**", index)) {
      const end = input.indexOf("**", index + 2);
      if (end !== -1) {
        flush();
        nodes.push({ type: "bold", children: parseInline(input.slice(index + 2, end)) });
        index = end + 2;
        continue;
      }
    }

    if (input[index] === "[") {
      const labelEnd = input.indexOf("]", index + 1);
      if (labelEnd !== -1 && input[labelEnd + 1] === "(") {
        const hrefEnd = input.indexOf(")", labelEnd + 2);
        if (hrefEnd !== -1) {
          flush();
          nodes.push({
            type: "link",
            href: input.slice(labelEnd + 2, hrefEnd).trim(),
            children: parseInline(input.slice(index + 1, labelEnd)),
          });
          index = hrefEnd + 1;
          continue;
        }
      }
    }

    text += input[index];
    index += 1;
  }

  flush();
  return nodes;
}

function isTableLine(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.startsWith("|") && trimmed.endsWith("|") && trimmed.length > 1;
}

function splitTableRow(line: string): string[] {
  return line.trim().slice(1, -1).split("|").map((cell) => cell.trim());
}

function isSeparatorRow(cells: readonly string[]): boolean {
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function listItem(line: string, ordered: boolean): string | null {
  const match = ordered ? line.match(/^\d+\.\s+(.*)$/) : line.match(/^-\s+(.*)$/);
  return match ? match[1] : null;
}

function isStructural(line: string): boolean {
  const trimmed = line.trim();
  return (
    /^#{1,3}\s+/.test(trimmed) ||
    imagePattern.test(trimmed) ||
    isTableLine(trimmed) ||
    /^-\s+/.test(trimmed) ||
    /^\d+\.\s+/.test(trimmed)
  );
}

export function parseWatchMarkdown(
  markdown: string,
  headingIds: Readonly<Record<string, string>> = {}
): WatchBlock[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: WatchBlock[] = [];
  const usedIds = new Set<string>();
  let index = 0;
  let seenImage = false;
  let markNextListAsToc = false;

  const headingId = (text: string): string => {
    const base = headingIds[text] || slugifyHeading(text) || "section";
    let id = base;
    let suffix = 2;
    while (usedIds.has(id)) {
      id = `${base}-${suffix}`;
      suffix += 1;
    }
    usedIds.add(id);
    return id;
  };

  while (index < lines.length) {
    const raw = lines[index];
    const trimmed = raw.trim();
    if (!trimmed) {
      index += 1;
      continue;
    }

    const image = trimmed.match(imagePattern);
    if (image) {
      const priority = !seenImage;
      seenImage = true;
      blocks.push({ type: "image", alt: image[1], src: image[2], priority });
      markNextListAsToc = false;
      index += 1;
      continue;
    }

    const heading = trimmed.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      const text = heading[2].trim();
      blocks.push({
        type: "heading",
        level: heading[1].length as 1 | 2 | 3,
        text,
        id: headingId(text),
      });
      markNextListAsToc = false;
      index += 1;
      continue;
    }

    if (isTableLine(trimmed)) {
      const rows: string[][] = [];
      while (index < lines.length && isTableLine(lines[index])) {
        rows.push(splitTableRow(lines[index]));
        index += 1;
      }
      const headers = (rows[0] ?? []).map((cell) => parseInline(cell));
      const body = rows.slice(1).filter((row) => !isSeparatorRow(row));
      blocks.push({
        type: "table",
        headers,
        rows: body.map((row) => row.map((cell) => parseInline(cell))),
      });
      markNextListAsToc = false;
      continue;
    }

    if (/^\*\*\[Begin Your Quest\]\([^)]+\)\*\*$/.test(trimmed)) {
      blocks.push({ type: "paragraph", inlines: parseInline(trimmed) });
      markNextListAsToc = false;
      index += 1;
      continue;
    }

    const unordered = listItem(trimmed, false);
    const ordered = listItem(trimmed, true);
    if (unordered !== null || ordered !== null) {
      const isOrdered = ordered !== null;
      const items: InlineNode[][] = [];
      while (index < lines.length) {
        const item = listItem(lines[index].trim(), isOrdered);
        if (item === null) break;
        items.push(parseInline(item));
        index += 1;
      }
      blocks.push({ type: "list", ordered: isOrdered, items, toc: markNextListAsToc && !isOrdered });
      markNextListAsToc = false;
      continue;
    }

    const parts = [trimmed];
    index += 1;
    while (index < lines.length && lines[index].trim() && !isStructural(lines[index])) {
      parts.push(lines[index].trim());
      index += 1;
    }
    const inlines = parseInline(parts.join(" "));
    blocks.push({ type: "paragraph", inlines });
    markNextListAsToc = inlineText(inlines).trim() === "On this page";
  }

  return blocks;
}

export function extractWatchFaqs(blocks: readonly WatchBlock[]): WatchFaqItem[] {
  const faqs: WatchFaqItem[] = [];
  let inFaq = false;

  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index];
    if (block.type === "heading" && block.level === 2) {
      inFaq = block.text.includes("FAQ");
      continue;
    }
    if (!inFaq || block.type !== "heading" || block.level !== 3) continue;

    const answer = blocks[index + 1];
    if (!answer || answer.type !== "paragraph") {
      throw new Error(`FAQ question has no paragraph answer: ${block.text}`);
    }
    faqs.push({
      question: block.text.trim(),
      answer: inlineText(answer.inlines).trim(),
    });
  }

  return faqs;
}

export function questCtaHref(block: WatchBlock): string | null {
  if (block.type !== "paragraph" || block.inlines.length !== 1) return null;
  const only = block.inlines[0];
  const link =
    only.type === "link"
      ? only
      : only.type === "bold" && only.children.length === 1 && only.children[0].type === "link"
        ? only.children[0]
        : null;
  if (!link || inlineText(link.children).trim() !== "Begin Your Quest") return null;
  if (!link.href.startsWith("/begin-your-quest")) return null;
  return link.href;
}

export function watchBlocksText(blocks: readonly WatchBlock[]): string {
  return blocks
    .map((block) => {
      switch (block.type) {
        case "heading":
          return block.text;
        case "paragraph":
          return inlineText(block.inlines);
        case "list":
          return block.items.map((item) => inlineText(item)).join("\n");
        case "table":
          return [...block.headers, ...block.rows.flat()].map((cell) => inlineText(cell)).join("\n");
        case "image":
          return block.alt;
        default:
          return "";
      }
    })
    .join("\n");
}
