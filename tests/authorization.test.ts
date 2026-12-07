import { describe, expect, it } from "vitest";
import { canEdit, canManage } from "../src/features/documents/authorization";
import { SaveQueue } from "../src/features/documents/saveQueue";
import { validateImportFile, parseImportedText } from "../src/features/file-import/parser";

describe("document authorization", () => {
  it("allows owners and editors to edit but not viewers", () => {
    expect(canEdit("owner")).toBe(true);
    expect(canEdit("editor")).toBe(true);
    expect(canEdit("viewer")).toBe(false);
  });

  it("restricts management to owners", () => {
    expect(canManage("owner")).toBe(true);
    expect(canManage("editor")).toBe(false);
    expect(canManage("viewer")).toBe(false);
  });
});

describe("document autosave queue", () => {
  it("serializes writes so an older request cannot finish after a newer one", async () => {
    const writes: number[] = [];
    let releaseFirst: () => void = () => {};
    const queue = new SaveQueue<{ content: number }>(async ({ content }) => {
      writes.push(content);
      if (content === 1) await new Promise<void>((resolve) => { releaseFirst = resolve; });
    });

    const first = queue.enqueue({ content: 1 });
    const second = queue.enqueue({ content: 2 });
    releaseFirst();
    await Promise.all([first, second]);

    expect(writes).toEqual([1, 2]);
  });
});

describe("file import", () => {
  it("rejects unsupported file types", () => {
    expect(() => validateImportFile("report.pdf", "application/pdf", 100)).toThrow(
      "Only TXT and Markdown files are supported",
    );
  });

  it("rejects files larger than 1 MB", () => {
    expect(() => validateImportFile("notes.md", "text/markdown", 1024 * 1024 + 1)).toThrow(
      "smaller",
    );
  });

  it("preserves markdown headings and lists", () => {
    const content = parseImportedText("notes.md", "# Plan\n- First\n- Second\n\n1. One");
    expect(content.content[0]).toMatchObject({ type: "heading", attrs: { level: 1 } });
    expect(content.content[1].type).toBe("bulletList");
    expect(content.content[2].type).toBe("orderedList");
  });
});
