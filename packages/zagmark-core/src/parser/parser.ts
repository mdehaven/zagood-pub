import type {
  BlockNode,
  InlineNode,
  HeadingNode,
  ParagraphNode,
  CodeBlockNode,
  BlockquoteNode,
  ListNode,
  ListItemNode,
  TableNode,
  TableCellNode,
  ThematicBreakNode,
  PageBreakNode,
  DirectiveNode,
  ColumnsNode,
  ContactNode,
  FootnoteDefNode,
  Document,
} from "../ast/types.js";
import { parseFrontmatter } from "./frontmatter.js";

// ─── Public API ─────────────────────────────────────────────

export function parse(source: string): Document {
  const { frontmatter, body } = parseFrontmatter(source);
  const lines = body.split(/\r?\n/);
  const ctx: ParseContext = { lines, pos: 0, footnotes: new Map() };
  const children = parseBlocks(ctx);

  return {
    type: "document",
    frontmatter,
    children,
    footnotes: ctx.footnotes,
  };
}

// ─── Parse context ──────────────────────────────────────────

interface ParseContext {
  lines: string[];
  pos: number;
  footnotes: Map<string, FootnoteDefNode>;
}

function currentLine(ctx: ParseContext): string | undefined {
  return ctx.lines[ctx.pos];
}

function advance(ctx: ParseContext): string {
  return ctx.lines[ctx.pos++]!;
}

function hasMore(ctx: ParseContext): boolean {
  return ctx.pos < ctx.lines.length;
}

// ─── Block parsing ──────────────────────────────────────────

function parseBlocks(ctx: ParseContext): BlockNode[] {
  const blocks: BlockNode[] = [];

  while (hasMore(ctx)) {
    const line = currentLine(ctx)!;

    // Skip blank lines
    if (line.trim() === "") {
      advance(ctx);
      continue;
    }

    const block = parseBlock(ctx);
    if (block) {
      blocks.push(block);
    }
  }

  return blocks;
}

function parseBlock(ctx: ParseContext): BlockNode | null {
  const line = currentLine(ctx)!;

  // Page break: ===+
  if (/^={3,}\s*$/.test(line)) {
    advance(ctx);
    return { type: "pageBreak" } as PageBreakNode;
  }

  // Thematic break: ---+
  if (/^-{3,}\s*$/.test(line)) {
    advance(ctx);
    return { type: "thematicBreak" } as ThematicBreakNode;
  }

  // Heading: # ...
  const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
  if (headingMatch) {
    advance(ctx);
    return {
      type: "heading",
      level: headingMatch[1].length as 1 | 2 | 3 | 4 | 5 | 6,
      children: parseInline(headingMatch[2]),
    } as HeadingNode;
  }

  // Code block: ```
  if (line.startsWith("```")) {
    return parseCodeBlock(ctx);
  }

  // Directive: :::
  if (line.startsWith(":::")) {
    return parseDirective(ctx);
  }

  // Blockquote: >
  if (line.startsWith("> ") || line === ">") {
    return parseBlockquote(ctx);
  }

  // Table: |
  if (line.startsWith("|") && ctx.pos + 1 < ctx.lines.length) {
    const nextLine = ctx.lines[ctx.pos + 1];
    if (nextLine && /^\|[\s:|-]+\|/.test(nextLine)) {
      return parseTable(ctx);
    }
  }

  // Footnote definition: [^id]:
  const fnMatch = line.match(/^\[\^([a-zA-Z0-9_-]+)\]:\s*(.+)$/);
  if (fnMatch) {
    advance(ctx);
    const node: FootnoteDefNode = {
      type: "footnoteDef",
      id: fnMatch[1],
      children: parseInline(fnMatch[2]),
    };
    ctx.footnotes.set(fnMatch[1], node);
    return node;
  }

  // Unordered list: - or *
  if (/^[-*]\s+/.test(line)) {
    return parseList(ctx, false);
  }

  // Ordered list: 1.
  if (/^\d+\.\s+/.test(line)) {
    return parseList(ctx, true);
  }

  // Paragraph (default)
  return parseParagraph(ctx);
}

// ─── Code block ─────────────────────────────────────────────

function parseCodeBlock(ctx: ParseContext): CodeBlockNode {
  const openLine = advance(ctx);
  const langMatch = openLine.match(/^```(\w*)$/);
  const language = langMatch?.[1] || null;
  const lines: string[] = [];

  while (hasMore(ctx)) {
    const line = currentLine(ctx)!;
    if (line.startsWith("```")) {
      advance(ctx);
      break;
    }
    lines.push(advance(ctx));
  }

  return {
    type: "codeBlock",
    language,
    value: lines.join("\n"),
  };
}

// ─── Directive ──────────────────────────────────────────────

function parseDirective(ctx: ParseContext): BlockNode {
  const openLine = advance(ctx);
  const match = openLine.match(
    /^:::\s*([a-zA-Z][a-zA-Z0-9-]*)(?:\.([a-zA-Z][a-zA-Z0-9_-]*))?(?:\(([^)]*)\))?\s*$/
  );

  if (!match) {
    // Malformed directive — treat as paragraph
    return {
      type: "paragraph",
      children: parseInline(openLine),
    };
  }

  const name = match[1];
  const className = match[2] || null;
  const params = match[3] ? match[3].split(",").map((s) => s.trim()) : [];

  // Collect body lines until closing :::
  const bodyLines: string[] = [];
  while (hasMore(ctx)) {
    const line = currentLine(ctx)!;
    if (/^:::\s*$/.test(line)) {
      advance(ctx);
      break;
    }
    bodyLines.push(advance(ctx));
  }

  const bodyText = bodyLines.join("\n");

  // Handle special directives
  if (name === "columns") {
    return parseColumnsDirective(bodyText, params);
  }
  if (name === "contact") {
    return parseContactDirective(bodyText);
  }

  // Generic directive — parse body as blocks
  const innerCtx: ParseContext = {
    lines: bodyLines.map((l) => (l.startsWith("  ") ? l.slice(2) : l)),
    pos: 0,
    footnotes: ctx.footnotes,
  };
  const children = parseBlocks(innerCtx);

  return {
    type: "directive",
    name,
    className,
    params,
    children,
  } as DirectiveNode;
}

function parseColumnsDirective(body: string, params: string[]): ColumnsNode {
  const count = params.length > 0 ? parseInt(params[0], 10) || 2 : 2;
  const columnTexts = body.split(/\|\|\|/);

  const columns: BlockNode[][] = columnTexts.map((colText) => {
    const lines = colText.trim().split(/\r?\n/);
    const innerCtx: ParseContext = { lines, pos: 0, footnotes: new Map() };
    return parseBlocks(innerCtx);
  });

  return { type: "columns", count, columns };
}

function parseContactDirective(body: string): ContactNode {
  const lines = body.trim().split(/\r?\n/);
  const allItems: InlineNode[][] = [];

  for (const line of lines) {
    const parts = line.split("|").map((s) => s.trim()).filter(Boolean);
    for (const part of parts) {
      allItems.push(parseInline(part));
    }
  }

  return { type: "contact", items: allItems };
}

// ─── Blockquote ─────────────────────────────────────────────

function parseBlockquote(ctx: ParseContext): BlockquoteNode {
  const contentLines: string[] = [];

  while (hasMore(ctx)) {
    const line = currentLine(ctx)!;
    if (line.startsWith("> ")) {
      contentLines.push(advance(ctx).slice(2));
    } else if (line === ">") {
      contentLines.push("");
      advance(ctx);
    } else {
      break;
    }
  }

  const innerCtx: ParseContext = {
    lines: contentLines,
    pos: 0,
    footnotes: ctx.footnotes,
  };
  const children = parseBlocks(innerCtx);

  return { type: "blockquote", children };
}

// ─── Table ──────────────────────────────────────────────────

function parseTable(ctx: ParseContext): TableNode {
  const headerLine = advance(ctx);
  const sepLine = advance(ctx);

  const headers = parseTableRow(headerLine);
  const alignments = parseTableAlignments(sepLine);
  const rows: TableCellNode[][] = [];

  while (hasMore(ctx)) {
    const line = currentLine(ctx)!;
    if (!line.startsWith("|")) break;
    rows.push(parseTableRow(advance(ctx)));
  }

  return { type: "table", headers, alignments, rows };
}

function parseTableRow(line: string): TableCellNode[] {
  // Remove leading/trailing pipes and split
  const trimmed = line.replace(/^\|/, "").replace(/\|$/, "");
  const cells = trimmed.split("|");
  return cells.map((cell) => ({
    type: "tableCell" as const,
    children: parseInline(cell.trim()),
  }));
}

function parseTableAlignments(
  line: string
): ("left" | "center" | "right" | null)[] {
  const trimmed = line.replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => {
    const c = cell.trim();
    if (c.startsWith(":") && c.endsWith(":")) return "center";
    if (c.endsWith(":")) return "right";
    if (c.startsWith(":")) return "left";
    return null;
  });
}

// ─── List ───────────────────────────────────────────────────

function parseList(ctx: ParseContext, ordered: boolean): ListNode {
  const items: ListItemNode[] = [];
  const markerRe = ordered ? /^(\d+)\.\s+(.*)$/ : /^[-*]\s+(.*)$/;
  let start: number | undefined;

  while (hasMore(ctx)) {
    const line = currentLine(ctx)!;
    const match = line.match(markerRe);
    if (!match) break;

    advance(ctx);
    const content = ordered ? match[2] : match[1];
    if (ordered && start === undefined) {
      start = parseInt(match[1], 10);
    }

    // Collect continuation lines (indented by 2+ spaces)
    const contentLines = [content];
    while (hasMore(ctx)) {
      const next = currentLine(ctx)!;
      if (next.startsWith("  ") && !markerRe.test(next)) {
        contentLines.push(advance(ctx).slice(2));
      } else {
        break;
      }
    }

    items.push({
      type: "listItem",
      children: [
        {
          type: "paragraph",
          children: parseInline(contentLines.join("\n")),
        },
      ],
    });
  }

  return { type: "list", ordered, start, items };
}

// ─── Paragraph ──────────────────────────────────────────────

function parseParagraph(ctx: ParseContext): ParagraphNode {
  const lines: string[] = [];

  while (hasMore(ctx)) {
    const line = currentLine(ctx)!;

    // Stop at blank lines or block-level elements
    if (line.trim() === "") break;
    if (/^#{1,6}\s/.test(line)) break;
    if (/^={3,}\s*$/.test(line)) break;
    if (/^-{3,}\s*$/.test(line)) break;
    if (line.startsWith("```")) break;
    if (line.startsWith(":::")) break;
    if (line.startsWith("> ")) break;
    if (line.startsWith("|")) break;
    if (/^[-*]\s+/.test(line)) break;
    if (/^\d+\.\s+/.test(line)) break;
    if (/^\[\^[a-zA-Z0-9_-]+\]:/.test(line)) break;

    lines.push(advance(ctx));
  }

  return {
    type: "paragraph",
    children: parseInline(lines.join("\n")),
  };
}

// ─── Inline parsing ─────────────────────────────────────────

export function parseInline(text: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let i = 0;
  let textBuf = "";

  function flushText() {
    if (textBuf) {
      nodes.push({ type: "text", value: textBuf });
      textBuf = "";
    }
  }

  while (i < text.length) {
    // Newline within paragraph → soft break (space)
    if (text[i] === "\n") {
      textBuf += " ";
      i++;
      continue;
    }

    // Hard line break: backslash before newline
    if (text[i] === "\\" && text[i + 1] === "\n") {
      flushText();
      nodes.push({ type: "lineBreak" });
      i += 2;
      continue;
    }

    // Variable: {{name}}
    if (text[i] === "{" && text[i + 1] === "{") {
      const end = text.indexOf("}}", i + 2);
      if (end !== -1) {
        flushText();
        nodes.push({ type: "variable", name: text.slice(i + 2, end) });
        i = end + 2;
        continue;
      }
    }

    // Inline class: [text]{.class}
    if (text[i] === "[" && !text.startsWith("[^", i) && !text.startsWith("![", i > 0 ? i - 1 : i)) {
      const result = tryParseInlineClass(text, i);
      if (result) {
        flushText();
        nodes.push(result.node);
        i = result.end;
        continue;
      }
    }

    // Footnote reference: [^id]
    if (text[i] === "[" && text[i + 1] === "^") {
      const end = text.indexOf("]", i + 2);
      if (end !== -1 && !text.startsWith("]:", end)) {
        flushText();
        nodes.push({ type: "footnoteRef", id: text.slice(i + 2, end) });
        i = end + 1;
        continue;
      }
    }

    // Image: ![alt](url)
    if (text[i] === "!" && text[i + 1] === "[") {
      const result = tryParseImage(text, i);
      if (result) {
        flushText();
        nodes.push(result.node);
        i = result.end;
        continue;
      }
    }

    // Link: [text](url)
    if (text[i] === "[" && text[i - 1] !== "!") {
      const result = tryParseLink(text, i);
      if (result) {
        flushText();
        nodes.push(result.node);
        i = result.end;
        continue;
      }
    }

    // Bold: **text**
    if (text[i] === "*" && text[i + 1] === "*") {
      const end = text.indexOf("**", i + 2);
      if (end !== -1) {
        flushText();
        nodes.push({
          type: "bold",
          children: parseInline(text.slice(i + 2, end)),
        });
        i = end + 2;
        continue;
      }
    }

    // Italic: *text* (but not **)
    if (text[i] === "*" && text[i + 1] !== "*") {
      const end = findClosingDelimiter(text, i + 1, "*");
      if (end !== -1) {
        flushText();
        nodes.push({
          type: "italic",
          children: parseInline(text.slice(i + 1, end)),
        });
        i = end + 1;
        continue;
      }
    }

    // Strikethrough: ~~text~~
    if (text[i] === "~" && text[i + 1] === "~") {
      const end = text.indexOf("~~", i + 2);
      if (end !== -1) {
        flushText();
        nodes.push({
          type: "strikethrough",
          children: parseInline(text.slice(i + 2, end)),
        });
        i = end + 2;
        continue;
      }
    }

    // Inline code: `code`
    if (text[i] === "`") {
      const end = text.indexOf("`", i + 1);
      if (end !== -1) {
        flushText();
        nodes.push({ type: "inlineCode", value: text.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }

    // Plain text character
    textBuf += text[i];
    i++;
  }

  flushText();
  return mergeTextNodes(nodes);
}

// ─── Inline helpers ─────────────────────────────────────────

function tryParseInlineClass(
  text: string,
  start: number
): { node: InlineNode; end: number } | null {
  // [text]{.class}
  const closeBracket = findMatchingBracket(text, start, "[", "]");
  if (closeBracket === -1) return null;

  if (text[closeBracket + 1] !== "{" || text[closeBracket + 2] !== ".") {
    return null;
  }

  const closeBrace = text.indexOf("}", closeBracket + 3);
  if (closeBrace === -1) return null;

  const innerText = text.slice(start + 1, closeBracket);
  const className = text.slice(closeBracket + 3, closeBrace);

  return {
    node: {
      type: "inlineClass",
      className,
      children: parseInline(innerText),
    },
    end: closeBrace + 1,
  };
}

function tryParseImage(
  text: string,
  start: number
): { node: InlineNode; end: number } | null {
  // ![alt](url)
  const closeBracket = text.indexOf("]", start + 2);
  if (closeBracket === -1 || text[closeBracket + 1] !== "(") return null;

  const closeParen = text.indexOf(")", closeBracket + 2);
  if (closeParen === -1) return null;

  return {
    node: {
      type: "image",
      alt: text.slice(start + 2, closeBracket),
      url: text.slice(closeBracket + 2, closeParen),
    },
    end: closeParen + 1,
  };
}

function tryParseLink(
  text: string,
  start: number
): { node: InlineNode; end: number } | null {
  // [text](url)
  const closeBracket = findMatchingBracket(text, start, "[", "]");
  if (closeBracket === -1 || text[closeBracket + 1] !== "(") return null;

  const closeParen = text.indexOf(")", closeBracket + 2);
  if (closeParen === -1) return null;

  const innerText = text.slice(start + 1, closeBracket);
  const url = text.slice(closeBracket + 2, closeParen);

  return {
    node: {
      type: "link",
      url,
      children: parseInline(innerText),
    },
    end: closeParen + 1,
  };
}

function findMatchingBracket(
  text: string,
  start: number,
  open: string,
  close: string
): number {
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === open) depth++;
    if (text[i] === close) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function findClosingDelimiter(
  text: string,
  start: number,
  delimiter: string
): number {
  for (let i = start; i < text.length; i++) {
    if (text[i] === delimiter && text[i + 1] !== delimiter) {
      return i;
    }
  }
  return -1;
}

function mergeTextNodes(nodes: InlineNode[]): InlineNode[] {
  const result: InlineNode[] = [];
  for (const node of nodes) {
    if (
      node.type === "text" &&
      result.length > 0 &&
      result[result.length - 1].type === "text"
    ) {
      (result[result.length - 1] as { value: string }).value += node.value;
    } else {
      result.push(node);
    }
  }
  return result;
}
