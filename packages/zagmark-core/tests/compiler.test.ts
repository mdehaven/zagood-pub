import { describe, it, expect } from "vitest";
import { parse } from "../src/parser/parser.js";
import { compileHtml } from "../src/compiler/html.js";
import { compileCss } from "../src/compiler/css.js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixture = (name: string) =>
  readFileSync(join(__dirname, "fixtures", name), "utf-8");

// ─── HTML Compiler ──────────────────────────────────────────

describe("compileHtml", () => {
  it("produces a full HTML document by default", () => {
    const doc = parse("# Hello\n");
    const html = compileHtml(doc);
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("<html");
    expect(html).toContain("</html>");
  });

  it("produces a fragment when standalone is false", () => {
    const doc = parse("# Hello\n");
    const html = compileHtml(doc, { standalone: false });
    expect(html).not.toContain("<!DOCTYPE html>");
    expect(html).toContain('<h1 class="zm-h1">Hello</h1>');
  });

  it("renders headings with zm classes", () => {
    const doc = parse("# Title\n## Subtitle\n");
    const html = compileHtml(doc, { standalone: false });
    expect(html).toContain('<h1 class="zm-h1">Title</h1>');
    expect(html).toContain('<h2 class="zm-h2">Subtitle</h2>');
  });

  it("renders bold and italic", () => {
    const doc = parse("**bold** and *italic*\n");
    const html = compileHtml(doc, { standalone: false });
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<em>italic</em>");
  });

  it("renders links", () => {
    const doc = parse("[Click](https://example.com)\n");
    const html = compileHtml(doc, { standalone: false });
    expect(html).toContain('<a href="https://example.com">Click</a>');
  });

  it("renders images", () => {
    const doc = parse("![Photo](photo.jpg)\n");
    const html = compileHtml(doc, { standalone: false });
    expect(html).toContain('<img src="photo.jpg" alt="Photo">');
  });

  it("renders code blocks", () => {
    const doc = parse("```js\nconst x = 1;\n```\n");
    const html = compileHtml(doc, { standalone: false });
    expect(html).toContain('class="zm-codeblock"');
    expect(html).toContain('class="language-js"');
    expect(html).toContain("const x = 1;");
  });

  it("renders page breaks", () => {
    const doc = parse("Before\n\n===\n\nAfter\n");
    const html = compileHtml(doc, { standalone: false });
    expect(html).toContain('class="zm-pagebreak"');
  });

  it("renders thematic breaks", () => {
    const doc = parse("Before\n\n---\n\nAfter\n");
    const html = compileHtml(doc, { standalone: false });
    expect(html).toContain('class="zm-divider"');
  });

  it("renders tables", () => {
    const src = "| A | B |\n|---|---|\n| 1 | 2 |\n";
    const doc = parse(src);
    const html = compileHtml(doc, { standalone: false });
    expect(html).toContain('class="zm-table"');
    expect(html).toContain("<th>");
    expect(html).toContain("<td>");
  });

  it("renders blockquotes", () => {
    const doc = parse("> Quoted text\n");
    const html = compileHtml(doc, { standalone: false });
    expect(html).toContain('class="zm-blockquote"');
  });

  it("renders unordered lists", () => {
    const doc = parse("- One\n- Two\n");
    const html = compileHtml(doc, { standalone: false });
    expect(html).toContain('class="zm-list"');
    expect(html).toContain("<li>");
  });

  it("renders columns", () => {
    const src = "::: columns(2)\nLeft\n|||\nRight\n:::\n";
    const doc = parse(src);
    const html = compileHtml(doc, { standalone: false });
    expect(html).toContain('class="zm-columns zm-cols-2"');
    expect(html).toContain('class="zm-col"');
  });

  it("renders contact bar", () => {
    const src = "::: contact\nJane | jane@test.com\n:::\n";
    const doc = parse(src);
    const html = compileHtml(doc, { standalone: false });
    expect(html).toContain('class="zm-contact"');
    expect(html).toContain('class="zm-contact-item"');
  });

  it("renders footnotes", () => {
    const src = "Text[^1].\n\n[^1]: Footnote.\n";
    const doc = parse(src);
    const html = compileHtml(doc, { standalone: false });
    expect(html).toContain('class="zm-fn-ref"');
    expect(html).toContain('class="zm-footnotes"');
    expect(html).toContain('id="fn-1"');
  });

  it("renders inline classes", () => {
    const doc = parse("[styled]{.highlight}\n");
    const html = compileHtml(doc, { standalone: false });
    expect(html).toContain('<span class="highlight">styled</span>');
  });

  it("resolves variables from frontmatter", () => {
    const src = "---\ntitle: Test Title\n---\n\n# {{title}}\n";
    const doc = parse(src);
    const html = compileHtml(doc, { standalone: false });
    expect(html).toContain("Test Title");
  });

  it("injects theme CSS", () => {
    const doc = parse("# Hello\n");
    const html = compileHtml(doc, { themeCss: ".custom { color: red; }" });
    expect(html).toContain(".custom { color: red; }");
  });

  it("escapes HTML in text", () => {
    const doc = parse("Use <script> tags carefully.\n");
    const html = compileHtml(doc, { standalone: false });
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>");
  });
});

// ─── CSS Compiler ───────────────────────────────────────────

describe("compileCss", () => {
  it("generates @page rules from frontmatter", () => {
    const doc = parse(fixture("full.zm"));
    const css = compileCss(doc.frontmatter);
    expect(css).toContain("@page");
    expect(css).toContain("8.5in 11in");
    expect(css).toContain("margin: 0.75in");
  });

  it("generates header/footer margin boxes", () => {
    const doc = parse(fixture("full.zm"));
    const css = compileCss(doc.frontmatter);
    expect(css).toContain("@top-left");
    expect(css).toContain("@top-right");
    expect(css).toContain("@bottom-center");
    expect(css).toContain("counter(page)");
    expect(css).toContain("counter(pages)");
  });

  it("includes base styles", () => {
    const doc = parse("# Hello\n");
    const css = compileCss(doc.frontmatter);
    expect(css).toContain("box-sizing: border-box");
    expect(css).toContain("zm-pagebreak");
    expect(css).toContain("page-break-after: always");
  });

  it("handles empty frontmatter", () => {
    const doc = parse("# Hello\n");
    const css = compileCss(doc.frontmatter);
    expect(css).toBeTruthy();
    // Should still have base styles even without page config
    expect(css).toContain("box-sizing");
  });
});

// ─── Integration ────────────────────────────────────────────

describe("integration", () => {
  it("compiles full.zm to complete HTML", () => {
    const doc = parse(fixture("full.zm"));
    const html = compileHtml(doc);
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("Full Feature Test");
    expect(html).toContain("zm-pagebreak");
    expect(html).toContain("zm-columns");
    expect(html).toContain("zm-contact");
    expect(html).toContain("zm-table");
    expect(html).toContain("zm-footnotes");
  });

  it("compiles resume.zm without errors", () => {
    const source = readFileSync(
      join(__dirname, "..", "..", "..", "examples", "resume.zm"),
      "utf-8"
    );
    const doc = parse(source);
    const html = compileHtml(doc);
    expect(html).toContain("Jane Smith");
    expect(html).toContain("zm-contact");
    expect(html).toContain("zm-columns");
  });
});
