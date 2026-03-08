import { describe, it, expect } from "vitest";
import { parse } from "../src/parser/parser.js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixture = (name: string) =>
  readFileSync(join(__dirname, "fixtures", name), "utf-8");

// ─── Frontmatter ────────────────────────────────────────────

describe("frontmatter", () => {
  it("parses YAML frontmatter", () => {
    const doc = parse(fixture("simple.zm"));
    expect(doc.frontmatter.title).toBe("Simple Test");
    expect(doc.frontmatter.author).toBe("Test Author");
  });

  it("returns default frontmatter when none present", () => {
    const doc = parse("# Just a heading\n");
    expect(doc.frontmatter.title).toBeUndefined();
  });

  it("parses page config", () => {
    const doc = parse(fixture("full.zm"));
    expect(doc.frontmatter.page?.size).toBe("letter");
    expect(doc.frontmatter.page?.margins).toBe("0.75in");
  });

  it("parses header/footer config", () => {
    const doc = parse(fixture("full.zm"));
    expect(doc.frontmatter.header?.left).toBe("{{author}}");
    expect(doc.frontmatter.footer?.center).toBe(
      "Page {{page}} of {{pages}}"
    );
  });
});

// ─── Headings ───────────────────────────────────────────────

describe("headings", () => {
  it("parses h1 through h6", () => {
    const source = [
      "# H1",
      "## H2",
      "### H3",
      "#### H4",
      "##### H5",
      "###### H6",
    ].join("\n");
    const doc = parse(source);
    const headings = doc.children.filter((n) => n.type === "heading");
    expect(headings).toHaveLength(6);
    expect(headings.map((h) => h.level)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("parses inline formatting in headings", () => {
    const doc = parse("# Hello **world**\n");
    const h = doc.children[0];
    expect(h.type).toBe("heading");
    if (h.type === "heading") {
      expect(h.children).toHaveLength(2);
      expect(h.children[0]).toEqual({ type: "text", value: "Hello " });
      expect(h.children[1].type).toBe("bold");
    }
  });
});

// ─── Paragraphs ─────────────────────────────────────────────

describe("paragraphs", () => {
  it("parses a simple paragraph", () => {
    const doc = parse("Hello world.\n");
    expect(doc.children[0].type).toBe("paragraph");
  });

  it("merges consecutive lines into one paragraph", () => {
    const doc = parse("Line one\nline two\n");
    const para = doc.children[0];
    expect(para.type).toBe("paragraph");
  });
});

// ─── Inline formatting ─────────────────────────────────────

describe("inline formatting", () => {
  it("parses bold text", () => {
    const doc = parse("This is **bold** text.\n");
    const para = doc.children[0];
    if (para.type === "paragraph") {
      const bold = para.children.find((n) => n.type === "bold");
      expect(bold).toBeDefined();
      if (bold?.type === "bold") {
        expect(bold.children[0]).toEqual({ type: "text", value: "bold" });
      }
    }
  });

  it("parses italic text", () => {
    const doc = parse("This is *italic* text.\n");
    const para = doc.children[0];
    if (para.type === "paragraph") {
      const italic = para.children.find((n) => n.type === "italic");
      expect(italic).toBeDefined();
    }
  });

  it("parses strikethrough", () => {
    const doc = parse("This is ~~removed~~ text.\n");
    const para = doc.children[0];
    if (para.type === "paragraph") {
      const strike = para.children.find((n) => n.type === "strikethrough");
      expect(strike).toBeDefined();
    }
  });

  it("parses inline code", () => {
    const doc = parse("Use `console.log` here.\n");
    const para = doc.children[0];
    if (para.type === "paragraph") {
      const code = para.children.find((n) => n.type === "inlineCode");
      expect(code).toBeDefined();
      if (code?.type === "inlineCode") {
        expect(code.value).toBe("console.log");
      }
    }
  });

  it("parses links", () => {
    const doc = parse("Visit [Example](https://example.com) now.\n");
    const para = doc.children[0];
    if (para.type === "paragraph") {
      const link = para.children.find((n) => n.type === "link");
      expect(link).toBeDefined();
      if (link?.type === "link") {
        expect(link.url).toBe("https://example.com");
        expect(link.children[0]).toEqual({ type: "text", value: "Example" });
      }
    }
  });

  it("parses images", () => {
    const doc = parse("![Alt](image.png)\n");
    const para = doc.children[0];
    if (para.type === "paragraph") {
      const img = para.children.find((n) => n.type === "image");
      expect(img).toBeDefined();
      if (img?.type === "image") {
        expect(img.alt).toBe("Alt");
        expect(img.url).toBe("image.png");
      }
    }
  });

  it("parses inline class", () => {
    const doc = parse("[styled]{.highlight}\n");
    const para = doc.children[0];
    if (para.type === "paragraph") {
      const cls = para.children.find((n) => n.type === "inlineClass");
      expect(cls).toBeDefined();
      if (cls?.type === "inlineClass") {
        expect(cls.className).toBe("highlight");
      }
    }
  });

  it("parses variables", () => {
    const doc = parse("Hello {{name}}.\n");
    const para = doc.children[0];
    if (para.type === "paragraph") {
      const variable = para.children.find((n) => n.type === "variable");
      expect(variable).toBeDefined();
      if (variable?.type === "variable") {
        expect(variable.name).toBe("name");
      }
    }
  });
});

// ─── Page break ─────────────────────────────────────────────

describe("page break", () => {
  it("parses === as page break", () => {
    const doc = parse("Before\n\n===\n\nAfter\n");
    const pb = doc.children.find((n) => n.type === "pageBreak");
    expect(pb).toBeDefined();
  });
});

// ─── Thematic break ─────────────────────────────────────────

describe("thematic break", () => {
  it("parses --- as thematic break", () => {
    const doc = parse("Before\n\n---\n\nAfter\n");
    const tb = doc.children.find((n) => n.type === "thematicBreak");
    expect(tb).toBeDefined();
  });
});

// ─── Code blocks ────────────────────────────────────────────

describe("code blocks", () => {
  it("parses fenced code block", () => {
    const doc = parse("```javascript\nconst x = 1;\n```\n");
    const code = doc.children[0];
    expect(code.type).toBe("codeBlock");
    if (code.type === "codeBlock") {
      expect(code.language).toBe("javascript");
      expect(code.value).toBe("const x = 1;");
    }
  });

  it("parses code block without language", () => {
    const doc = parse("```\nhello\n```\n");
    const code = doc.children[0];
    if (code.type === "codeBlock") {
      expect(code.language).toBeNull();
    }
  });
});

// ─── Lists ──────────────────────────────────────────────────

describe("lists", () => {
  it("parses unordered list", () => {
    const doc = parse("- One\n- Two\n- Three\n");
    const list = doc.children[0];
    expect(list.type).toBe("list");
    if (list.type === "list") {
      expect(list.ordered).toBe(false);
      expect(list.items).toHaveLength(3);
    }
  });

  it("parses ordered list", () => {
    const doc = parse("1. First\n2. Second\n");
    const list = doc.children[0];
    expect(list.type).toBe("list");
    if (list.type === "list") {
      expect(list.ordered).toBe(true);
      expect(list.items).toHaveLength(2);
    }
  });
});

// ─── Blockquote ─────────────────────────────────────────────

describe("blockquote", () => {
  it("parses blockquote", () => {
    const doc = parse("> This is quoted\n> Second line\n");
    const bq = doc.children[0];
    expect(bq.type).toBe("blockquote");
  });
});

// ─── Tables ─────────────────────────────────────────────────

describe("tables", () => {
  it("parses a table with headers and rows", () => {
    const src = "| A | B |\n|---|---|\n| 1 | 2 |\n| 3 | 4 |\n";
    const doc = parse(src);
    const table = doc.children[0];
    expect(table.type).toBe("table");
    if (table.type === "table") {
      expect(table.headers).toHaveLength(2);
      expect(table.rows).toHaveLength(2);
    }
  });

  it("parses column alignment", () => {
    const src = "| L | C | R |\n|:--|:--:|--:|\n| a | b | c |\n";
    const doc = parse(src);
    const table = doc.children[0];
    if (table.type === "table") {
      expect(table.alignments).toEqual(["left", "center", "right"]);
    }
  });
});

// ─── Directives ─────────────────────────────────────────────

describe("directives", () => {
  it("parses a generic section directive", () => {
    const src = "::: section.experience\n## Work\nSome content.\n:::\n";
    const doc = parse(src);
    const dir = doc.children[0];
    expect(dir.type).toBe("directive");
    if (dir.type === "directive") {
      expect(dir.name).toBe("section");
      expect(dir.className).toBe("experience");
    }
  });

  it("parses columns directive", () => {
    const src = "::: columns(2)\nLeft\n|||\nRight\n:::\n";
    const doc = parse(src);
    const cols = doc.children[0];
    expect(cols.type).toBe("columns");
    if (cols.type === "columns") {
      expect(cols.count).toBe(2);
      expect(cols.columns).toHaveLength(2);
    }
  });

  it("parses contact directive", () => {
    const src = "::: contact\nJane | jane@test.com | 555-1234\n:::\n";
    const doc = parse(src);
    const contact = doc.children[0];
    expect(contact.type).toBe("contact");
    if (contact.type === "contact") {
      expect(contact.items).toHaveLength(3);
    }
  });
});

// ─── Footnotes ──────────────────────────────────────────────

describe("footnotes", () => {
  it("parses footnote reference and definition", () => {
    const src = "Text with note[^1].\n\n[^1]: The footnote.\n";
    const doc = parse(src);

    // Check reference in paragraph
    const para = doc.children[0];
    if (para.type === "paragraph") {
      const ref = para.children.find((n) => n.type === "footnoteRef");
      expect(ref).toBeDefined();
      if (ref?.type === "footnoteRef") {
        expect(ref.id).toBe("1");
      }
    }

    // Check definition was collected
    expect(doc.footnotes.has("1")).toBe(true);
  });
});

// ─── Full fixture ───────────────────────────────────────────

describe("full fixture", () => {
  it("parses full.zm without errors", () => {
    const doc = parse(fixture("full.zm"));
    expect(doc.type).toBe("document");
    expect(doc.children.length).toBeGreaterThan(5);
    expect(doc.frontmatter.title).toBe("Full Feature Test");
  });

  it("contains expected block types", () => {
    const doc = parse(fixture("full.zm"));
    const types = new Set(doc.children.map((n) => n.type));
    expect(types.has("heading")).toBe(true);
    expect(types.has("contact")).toBe(true);
    expect(types.has("paragraph")).toBe(true);
    expect(types.has("columns")).toBe(true);
    expect(types.has("table")).toBe(true);
    expect(types.has("blockquote")).toBe(true);
    expect(types.has("list")).toBe(true);
    expect(types.has("codeBlock")).toBe(true);
    expect(types.has("pageBreak")).toBe(true);
    expect(types.has("thematicBreak")).toBe(true);
  });
});
