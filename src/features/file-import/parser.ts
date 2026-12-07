export type ImportedContent = {
  type: "doc";
  content: Array<Record<string, unknown>>;
};

const inlineText = (text: string) => {
  const nodes: Array<Record<string, unknown>> = [];
  const pattern = /(\*\*[^*]+\*\*|_[^_]+_|\*[^*]+\*)/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) nodes.push({ type: "text", text: text.slice(last, index) });
    const value = match[0];
    if (value.startsWith("**")) {
      nodes.push({ type: "text", text: value.slice(2, -2), marks: [{ type: "bold" }] });
    } else {
      nodes.push({ type: "text", text: value.slice(1, -1), marks: [{ type: "italic" }] });
    }
    last = index + value.length;
  }
  if (last < text.length) nodes.push({ type: "text", text: text.slice(last) });
  return nodes.length ? nodes : [{ type: "text", text }];
};

export function validateImportFile(fileName: string, mimeType: string, size: number) {
  if (size > 1024 * 1024) throw new Error("Files must be smaller than 1 MB");
  if (size === 0) throw new Error("The selected file is empty");
  const extension = fileName.toLowerCase().split(".").pop();
  if (!["txt", "md"].includes(extension ?? "")) throw new Error("Only TXT and Markdown files are supported");
  if (mimeType && ![
    "text/plain",
    "text/markdown",
    "text/x-markdown",
    "application/octet-stream",
  ].includes(mimeType)) {
    throw new Error("The uploaded file type is not supported");
  }
}

export function parseImportedText(fileName: string, text: string): ImportedContent {
  const clean = text.replace(/\r\n/g, "\n").replace(/\0/g, "").trim();
  if (!clean) throw new Error("The selected file is empty");
  if (fileName.toLowerCase().endsWith(".txt")) {
    return {
      type: "doc",
      content: clean.split(/\n{2,}|\n/).filter(Boolean).map((line) => ({
        type: "paragraph",
        content: [{ type: "text", text: line.trim() }],
      })),
    };
  }

  const content: Array<Record<string, unknown>> = [];
  let orderedOpen = false;
  let bulletOpen = false;
  for (const raw of clean.split("\n")) {
    const line = raw.trim();
    if (!line) {
      orderedOpen = false;
      bulletOpen = false;
      continue;
    }
    const heading = /^(#{1,3})\s+(.+)/.exec(line);
    if (heading) {
      orderedOpen = false;
      bulletOpen = false;
      content.push({
        type: `heading`,
        attrs: { level: heading[1].length },
        content: inlineText(heading[2]),
      });
      continue;
    }
    const bullet = /^[-*]\s+(.+)/.exec(line);
    if (bullet) {
      if (!bulletOpen) {
        content.push({ type: "bulletList", content: [] });
        bulletOpen = true;
        orderedOpen = false;
      }
      const list = content[content.length - 1];
      (list.content as Array<Record<string, unknown>>).push({
        type: "listItem",
        content: [{ type: "paragraph", content: inlineText(bullet[1]) }],
      });
      continue;
    }
    const ordered = /^\d+\.\s+(.+)/.exec(line);
    if (ordered) {
      if (!orderedOpen) {
        content.push({ type: "orderedList", content: [] });
        orderedOpen = true;
        bulletOpen = false;
      }
      const list = content[content.length - 1];
      (list.content as Array<Record<string, unknown>>).push({
        type: "listItem",
        content: [{ type: "paragraph", content: inlineText(ordered[1]) }],
      });
      continue;
    }
    orderedOpen = false;
    bulletOpen = false;
    content.push({ type: "paragraph", content: inlineText(line) });
  }
  return { type: "doc", content };
}
