import type {
  Frontmatter,
  HeaderFooterConfig,
} from "../ast/types.js";

// ─── Page-size lookup ──────────────────────────────────────

const PAGE_SIZES: Record<string, string> = {
  letter: "8.5in 11in",
  a4: "210mm 297mm",
  legal: "8.5in 14in",
};

// ─── Helpers ───────────────────────────────────────────────

/**
 * Replace `{{page}}` / `{{pages}}` with CSS counter functions,
 * and any other `{{varName}}` with the matching frontmatter value.
 * The result is a CSS `content` expression that may mix strings
 * and counter() calls via concatenation.
 */
function resolveTemplate(
  template: string,
  frontmatter: Frontmatter,
): string {
  // Split on {{...}} tokens, keeping the delimiters as capture groups.
  const parts = template.split(/(\{\{[^}]+\}\})/);

  const segments: string[] = [];

  for (const part of parts) {
    const match = part.match(/^\{\{(.+)\}\}$/);
    if (!match) {
      // Literal text — only emit if non-empty.
      if (part.length > 0) {
        segments.push(`"${cssEscape(part)}"`);
      }
      continue;
    }

    const key = match[1].trim();

    if (key === "page") {
      segments.push("counter(page)");
    } else if (key === "pages") {
      segments.push("counter(pages)");
    } else {
      // Look up the key in frontmatter; fall back to empty string.
      const value = frontmatter[key];
      segments.push(`"${cssEscape(String(value ?? ""))}"`);
    }
  }

  return segments.join(" ");
}

/** Escape characters that are special inside CSS string literals. */
function cssEscape(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\a ");
}

// ─── Margin-box emitters ───────────────────────────────────

function emitMarginBox(
  position: string,
  text: string | undefined,
  frontmatter: Frontmatter,
): string {
  if (text == null || text === "") return "";

  const content = resolveTemplate(text, frontmatter);
  return `  @${position} {\n    content: ${content};\n  }\n`;
}

function emitHeaderBoxes(
  header: HeaderFooterConfig | undefined,
  frontmatter: Frontmatter,
): string {
  if (!header) return "";
  let out = "";
  out += emitMarginBox("top-left", header.left, frontmatter);
  out += emitMarginBox("top-center", header.center, frontmatter);
  out += emitMarginBox("top-right", header.right, frontmatter);
  return out;
}

function emitFooterBoxes(
  footer: HeaderFooterConfig | undefined,
  frontmatter: Frontmatter,
): string {
  if (!footer) return "";
  let out = "";
  out += emitMarginBox("bottom-left", footer.left, frontmatter);
  out += emitMarginBox("bottom-center", footer.center, frontmatter);
  out += emitMarginBox("bottom-right", footer.right, frontmatter);
  return out;
}

// ─── @page rule ────────────────────────────────────────────

function emitPageRule(frontmatter: Frontmatter): string {
  const page = frontmatter.page;

  let sizeDecl = "";
  if (page) {
    const sizeValue = PAGE_SIZES[page.size] ?? page.size;
    const orientation = page.orientation ?? "portrait";
    sizeDecl = `  size: ${sizeValue} ${orientation};\n`;
  }

  let marginDecl = "";
  if (page?.margins) {
    if (typeof page.margins === "string") {
      marginDecl = `  margin: ${page.margins};\n`;
    } else {
      const { top, right, bottom, left } = page.margins;
      marginDecl = `  margin: ${top} ${right} ${bottom} ${left};\n`;
    }
  }

  const headerBoxes = emitHeaderBoxes(frontmatter.header, frontmatter);
  const footerBoxes = emitFooterBoxes(frontmatter.footer, frontmatter);

  // Only emit the rule if there is something to put in it.
  const body = sizeDecl + marginDecl + headerBoxes + footerBoxes;
  if (body.length === 0) return "";

  return `@page {\n${body}}\n`;
}

// ─── Base document styles ──────────────────────────────────

const BASE_STYLES = `*, *::before, *::after {
  box-sizing: border-box;
}

body {
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  line-height: 1.6;
  margin: 0;
  padding: 0;
}

.zm-pagebreak {
  page-break-after: always;
}
`;

// ─── Public API ────────────────────────────────────────────

/**
 * Generate a CSS string from ZagMark frontmatter configuration.
 *
 * The output includes:
 * - `@page` rules (size, orientation, margins, running headers/footers)
 * - Base document styles (body font, line-height, box-sizing)
 * - The `.zm-pagebreak` utility class
 * - Any custom CSS supplied via `frontmatter.css`
 */
export function compileCss(frontmatter: Frontmatter): string {
  const sections: string[] = [];

  // 1. @page rule
  const pageRule = emitPageRule(frontmatter);
  if (pageRule) {
    sections.push(pageRule);
  }

  // 2. Base styles
  sections.push(BASE_STYLES);

  // 3. User-supplied custom CSS
  if (frontmatter.css) {
    sections.push(frontmatter.css.trim() + "\n");
  }

  return sections.join("\n");
}
