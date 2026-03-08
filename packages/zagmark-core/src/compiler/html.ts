import type {
  Document,
  BlockNode,
  InlineNode,
  HeadingNode,
  ParagraphNode,
  CodeBlockNode,
  BlockquoteNode,
  ListNode,
  TableNode,
  ThematicBreakNode,
  PageBreakNode,
  DirectiveNode,
  ColumnsNode,
  ContactNode,
  FootnoteDefNode,
  Frontmatter,
} from "../ast/types.js";
import { compileCss } from "./css.js";

// ─── Public API ─────────────────────────────────────────────

export interface CompileOptions {
  /** Include full HTML document wrapper (html/head/body) */
  standalone?: boolean;
  /** Additional CSS to inject */
  themeCss?: string;
}

export function compileHtml(
  doc: Document,
  options: CompileOptions = {}
): string {
  const { standalone = true, themeCss } = options;
  const body = compileBlocks(doc.children, doc.frontmatter);

  // Collect footnotes
  const footnotesHtml = compileFootnotes(doc);

  if (!standalone) {
    return body + footnotesHtml;
  }

  const pageCss = compileCss(doc.frontmatter);
  const title = escapeHtml(doc.frontmatter.title ?? "ZagMark Document");

  const cssBlocks: string[] = [];
  cssBlocks.push(`<style>\n${pageCss}\n</style>`);
  if (themeCss) {
    cssBlocks.push(`<style>\n${themeCss}\n</style>`);
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  ${cssBlocks.join("\n  ")}
</head>
<body class="zm-document">
${body}${footnotesHtml}
</body>
</html>`;
}

// ─── Block compilation ──────────────────────────────────────

function compileBlocks(blocks: BlockNode[], fm: Frontmatter): string {
  return blocks.map((b) => compileBlock(b, fm)).join("\n");
}

function compileBlock(node: BlockNode, fm: Frontmatter): string {
  switch (node.type) {
    case "heading":
      return compileHeading(node, fm);
    case "paragraph":
      return compileParagraph(node, fm);
    case "codeBlock":
      return compileCodeBlock(node);
    case "blockquote":
      return compileBlockquote(node, fm);
    case "list":
      return compileList(node, fm);
    case "table":
      return compileTable(node, fm);
    case "thematicBreak":
      return `<hr class="zm-divider">`;
    case "pageBreak":
      return `<div class="zm-pagebreak"></div>`;
    case "directive":
      return compileDirective(node, fm);
    case "columns":
      return compileColumns(node, fm);
    case "contact":
      return compileContact(node, fm);
    case "footnoteDef":
      return ""; // Rendered separately at the end
  }
}

// ─── Heading ────────────────────────────────────────────────

function compileHeading(node: HeadingNode, fm: Frontmatter): string {
  const tag = `h${node.level}`;
  const content = compileInlines(node.children, fm);
  return `<${tag} class="zm-${tag}">${content}</${tag}>`;
}

// ─── Paragraph ──────────────────────────────────────────────

function compileParagraph(node: ParagraphNode, fm: Frontmatter): string {
  const content = compileInlines(node.children, fm);
  return `<p>${content}</p>`;
}

// ─── Code block ─────────────────────────────────────────────

function compileCodeBlock(node: CodeBlockNode): string {
  const langClass = node.language ? ` class="language-${node.language}"` : "";
  return `<pre class="zm-codeblock"><code${langClass}>${escapeHtml(node.value)}</code></pre>`;
}

// ─── Blockquote ─────────────────────────────────────────────

function compileBlockquote(node: BlockquoteNode, fm: Frontmatter): string {
  const content = compileBlocks(node.children, fm);
  return `<blockquote class="zm-blockquote">\n${content}\n</blockquote>`;
}

// ─── List ───────────────────────────────────────────────────

function compileList(node: ListNode, fm: Frontmatter): string {
  const tag = node.ordered ? "ol" : "ul";
  const startAttr =
    node.ordered && node.start !== undefined && node.start !== 1
      ? ` start="${node.start}"`
      : "";
  const items = node.items
    .map((item) => {
      const content = compileBlocks(item.children, fm);
      return `  <li>${content}</li>`;
    })
    .join("\n");
  return `<${tag}${startAttr} class="zm-list">\n${items}\n</${tag}>`;
}

// ─── Table ──────────────────────────────────────────────────

function compileTable(node: TableNode, fm: Frontmatter): string {
  const headers = node.headers
    .map((cell, i) => {
      const align = node.alignments[i];
      const style = align ? ` style="text-align: ${align}"` : "";
      return `      <th${style}>${compileInlines(cell.children, fm)}</th>`;
    })
    .join("\n");

  const rows = node.rows
    .map((row) => {
      const cells = row
        .map((cell, i) => {
          const align = node.alignments[i];
          const style = align ? ` style="text-align: ${align}"` : "";
          return `      <td${style}>${compileInlines(cell.children, fm)}</td>`;
        })
        .join("\n");
      return `    <tr>\n${cells}\n    </tr>`;
    })
    .join("\n");

  return `<table class="zm-table">
  <thead>
    <tr>
${headers}
    </tr>
  </thead>
  <tbody>
${rows}
  </tbody>
</table>`;
}

// ─── Directive ──────────────────────────────────────────────

function compileDirective(node: DirectiveNode, fm: Frontmatter): string {
  const classes = ["zm-section"];
  if (node.name !== "section") classes.push(`zm-${node.name}`);
  if (node.className) classes.push(node.className);

  const tag = node.name === "note" ? "aside" : "section";
  const content = compileBlocks(node.children, fm);

  return `<${tag} class="${classes.join(" ")}">\n${content}\n</${tag}>`;
}

// ─── Columns ────────────────────────────────────────────────

function compileColumns(node: ColumnsNode, fm: Frontmatter): string {
  const cols = node.columns
    .map((col) => {
      const content = compileBlocks(col, fm);
      return `  <div class="zm-col">\n${content}\n  </div>`;
    })
    .join("\n");

  return `<div class="zm-columns zm-cols-${node.count}">\n${cols}\n</div>`;
}

// ─── Contact ────────────────────────────────────────────────

function compileContact(node: ContactNode, fm: Frontmatter): string {
  const items = node.items
    .map((item) => `<span class="zm-contact-item">${compileInlines(item, fm)}</span>`)
    .join(`<span class="zm-sep">\u00B7</span>`);

  return `<div class="zm-contact">${items}</div>`;
}

// ─── Footnotes ──────────────────────────────────────────────

function compileFootnotes(doc: Document): string {
  if (doc.footnotes.size === 0) return "";

  const items: string[] = [];
  for (const [id, node] of doc.footnotes) {
    const content = compileInlines(node.children, doc.frontmatter);
    items.push(
      `  <li id="fn-${escapeAttr(id)}"><p>${content} <a href="#fnref-${escapeAttr(id)}" class="zm-fn-back">\u21A9</a></p></li>`
    );
  }

  return `\n<section class="zm-footnotes">
  <hr class="zm-divider">
  <ol>
${items.join("\n")}
  </ol>
</section>`;
}

// ─── Inline compilation ─────────────────────────────────────

function compileInlines(nodes: InlineNode[], fm: Frontmatter): string {
  return nodes.map((n) => compileInline(n, fm)).join("");
}

function compileInline(node: InlineNode, fm: Frontmatter): string {
  switch (node.type) {
    case "text":
      return escapeHtml(node.value);
    case "bold":
      return `<strong>${compileInlines(node.children, fm)}</strong>`;
    case "italic":
      return `<em>${compileInlines(node.children, fm)}</em>`;
    case "strikethrough":
      return `<del>${compileInlines(node.children, fm)}</del>`;
    case "inlineCode":
      return `<code>${escapeHtml(node.value)}</code>`;
    case "link":
      return `<a href="${escapeAttr(node.url)}">${compileInlines(node.children, fm)}</a>`;
    case "image":
      return `<img src="${escapeAttr(node.url)}" alt="${escapeAttr(node.alt)}">`;
    case "footnoteRef":
      return `<sup><a href="#fn-${escapeAttr(node.id)}" id="fnref-${escapeAttr(node.id)}" class="zm-fn-ref">${escapeHtml(node.id)}</a></sup>`;
    case "inlineClass":
      return `<span class="${escapeAttr(node.className)}">${compileInlines(node.children, fm)}</span>`;
    case "variable":
      return resolveVariable(node.name, fm);
    case "lineBreak":
      return "<br>";
  }
}

// ─── Helpers ────────────────────────────────────────────────

function resolveVariable(name: string, fm: Frontmatter): string {
  // Support dotted paths like "page.size"
  const parts = name.split(".");
  let value: unknown = fm;
  for (const part of parts) {
    if (value && typeof value === "object") {
      value = (value as Record<string, unknown>)[part];
    } else {
      return `{{${name}}}`;
    }
  }
  return typeof value === "string" ? escapeHtml(value) : `{{${name}}}`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
