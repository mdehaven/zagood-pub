/**
 * ZagMark decorations plugin for CodeMirror 6.
 *
 * A ViewPlugin that scans the document and applies Decoration objects
 * for partial WYSIWYG rendering.  Line decorations handle block-level
 * styling (headings, directives, page breaks, etc.) and mark decorations
 * handle inline formatting (bold, italic, code, variables, etc.).
 *
 * All CSS classes use a `zm-ed-` prefix and are styled by the companion
 * zagmark-theme.ts file.
 */

import {
  ViewPlugin,
  type ViewUpdate,
  Decoration,
  type DecorationSet,
  type EditorView,
} from "@codemirror/view";
import { RangeSetBuilder } from "@codemirror/state";

// ─── Regex patterns ─────────────────────────────────────────

// Line-level patterns
const RE_HEADING = /^(#{1,6})\s+(.+)$/;
const RE_DIRECTIVE_OPEN =
  /^(:::\s*[a-zA-Z][\w.-]*(?:\([^)]*\))?)\s*$/;
const RE_DIRECTIVE_CLOSE = /^:::\s*$/;
const RE_PAGE_BREAK = /^={3,}\s*$/;
const RE_THEMATIC_BREAK = /^-{3,}\s*$/;
const RE_BLOCKQUOTE = /^(>\s?)(.*)/;
const RE_COLUMN_SEP = /^\|\|\|\s*$/;

// Inline patterns (used with global flag for scanning)
const RE_BOLD = /\*\*(.+?)\*\*/g;
const RE_ITALIC = /(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g;
const RE_STRIKETHROUGH = /~~(.+?)~~/g;
const RE_INLINE_CODE = /`([^`]+)`/g;
const RE_VARIABLE = /\{\{([^}]+)\}\}/g;
const RE_FOOTNOTE_REF = /\[\^([a-zA-Z0-9_-]+)\]/g;

// ─── Decoration factories ───────────────────────────────────

// Line decorations
const headingLineDecos: Record<number, Decoration> = {
  1: Decoration.line({ class: "zm-ed-h1" }),
  2: Decoration.line({ class: "zm-ed-h2" }),
  3: Decoration.line({ class: "zm-ed-h3" }),
  4: Decoration.line({ class: "zm-ed-h4" }),
  5: Decoration.line({ class: "zm-ed-h5" }),
  6: Decoration.line({ class: "zm-ed-h6" }),
};

const directiveOpenDeco = Decoration.line({
  class: "zm-ed-directive-open",
});
const directiveCloseDeco = Decoration.line({
  class: "zm-ed-directive-close",
});
const pageBreakDeco = Decoration.line({
  class: "zm-ed-page-break",
});
const thematicBreakDeco = Decoration.line({
  class: "zm-ed-thematic-break",
});
const blockquoteDeco = Decoration.line({
  class: "zm-ed-blockquote",
});
const columnSepDeco = Decoration.line({
  class: "zm-ed-column-sep",
});

// Mark decorations (inline)
const boldMark = Decoration.mark({ class: "zm-ed-bold" });
const boldMarkerMark = Decoration.mark({
  class: "zm-ed-marker",
});
const italicMark = Decoration.mark({ class: "zm-ed-italic" });
const italicMarkerMark = Decoration.mark({
  class: "zm-ed-marker",
});
const strikeMark = Decoration.mark({
  class: "zm-ed-strikethrough",
});
const strikeMarkerMark = Decoration.mark({
  class: "zm-ed-marker",
});
const inlineCodeMark = Decoration.mark({
  class: "zm-ed-inline-code",
});
const inlineCodeMarkerMark = Decoration.mark({
  class: "zm-ed-marker",
});
const variableMark = Decoration.mark({
  class: "zm-ed-variable",
});
const footnoteRefMark = Decoration.mark({
  class: "zm-ed-footnote-ref",
});

// ─── Build decorations ──────────────────────────────────────

/**
 * Build the full DecorationSet for the visible document.
 *
 * We collect inline (mark) decorations in a first pass over visible
 * lines, then sort them, and finally merge them with line decorations
 * (collected by `buildDecorationsOrdered`) in strict document order
 * as required by RangeSetBuilder.
 */
function buildDecorations(view: EditorView): DecorationSet {
  const marks: { from: number; to: number; deco: Decoration }[] = [];

  // Track whether we're inside a code fence — skip inline parsing there
  let inCodeBlock = false;
  // Track whether we're inside frontmatter
  let inFrontmatter = false;
  let isFirstLine = true;

  for (const { from, to } of view.visibleRanges) {
    let pos = from;
    while (pos <= to) {
      const line = view.state.doc.lineAt(pos);
      const text = line.text;
      const lineStart = line.from;

      // ── Frontmatter tracking ────────────────────────
      if (isFirstLine && /^---\s*$/.test(text)) {
        inFrontmatter = true;
        isFirstLine = false;
        pos = line.to + 1;
        continue;
      }
      isFirstLine = false;

      if (inFrontmatter) {
        if (/^---\s*$/.test(text)) {
          inFrontmatter = false;
        }
        pos = line.to + 1;
        continue;
      }

      // ── Code fence tracking ─────────────────────────
      if (/^```/.test(text)) {
        inCodeBlock = !inCodeBlock;
        pos = line.to + 1;
        continue;
      }
      if (inCodeBlock) {
        pos = line.to + 1;
        continue;
      }

      // Skip lines that are purely structural (no inline content)
      if (
        RE_DIRECTIVE_OPEN.test(text) ||
        RE_DIRECTIVE_CLOSE.test(text) ||
        RE_PAGE_BREAK.test(text) ||
        RE_THEMATIC_BREAK.test(text) ||
        RE_COLUMN_SEP.test(text)
      ) {
        pos = line.to + 1;
        continue;
      }

      // ── Inline (mark) decorations ───────────────────

      // Bold **text**
      for (const m of text.matchAll(RE_BOLD)) {
        const matchStart = lineStart + m.index!;
        const matchEnd = matchStart + m[0].length;
        const innerStart = matchStart + 2;
        const innerEnd = matchEnd - 2;
        marks.push({ from: matchStart, to: innerStart, deco: boldMarkerMark });
        marks.push({ from: innerStart, to: innerEnd, deco: boldMark });
        marks.push({ from: innerEnd, to: matchEnd, deco: boldMarkerMark });
      }

      // Strikethrough ~~text~~ (check before italic to avoid conflicts)
      for (const m of text.matchAll(RE_STRIKETHROUGH)) {
        const matchStart = lineStart + m.index!;
        const matchEnd = matchStart + m[0].length;
        const innerStart = matchStart + 2;
        const innerEnd = matchEnd - 2;
        marks.push({
          from: matchStart,
          to: innerStart,
          deco: strikeMarkerMark,
        });
        marks.push({ from: innerStart, to: innerEnd, deco: strikeMark });
        marks.push({
          from: innerEnd,
          to: matchEnd,
          deco: strikeMarkerMark,
        });
      }

      // Italic *text* — skip positions already covered by bold
      for (const m of text.matchAll(RE_ITALIC)) {
        const matchStart = lineStart + m.index!;
        const matchEnd = matchStart + m[0].length;

        // Skip if this overlaps with a bold marker
        const overlapsWithBold = marks.some(
          (mark) =>
            (mark.deco === boldMarkerMark || mark.deco === boldMark) &&
            matchStart < mark.to &&
            matchEnd > mark.from,
        );
        if (overlapsWithBold) continue;

        const innerStart = matchStart + 1;
        const innerEnd = matchEnd - 1;
        marks.push({
          from: matchStart,
          to: innerStart,
          deco: italicMarkerMark,
        });
        marks.push({ from: innerStart, to: innerEnd, deco: italicMark });
        marks.push({
          from: innerEnd,
          to: matchEnd,
          deco: italicMarkerMark,
        });
      }

      // Inline code `text`
      for (const m of text.matchAll(RE_INLINE_CODE)) {
        const matchStart = lineStart + m.index!;
        const matchEnd = matchStart + m[0].length;
        const innerStart = matchStart + 1;
        const innerEnd = matchEnd - 1;
        marks.push({
          from: matchStart,
          to: innerStart,
          deco: inlineCodeMarkerMark,
        });
        marks.push({
          from: innerStart,
          to: innerEnd,
          deco: inlineCodeMark,
        });
        marks.push({
          from: innerEnd,
          to: matchEnd,
          deco: inlineCodeMarkerMark,
        });
      }

      // Variables {{name}}
      for (const m of text.matchAll(RE_VARIABLE)) {
        const matchStart = lineStart + m.index!;
        const matchEnd = matchStart + m[0].length;
        marks.push({ from: matchStart, to: matchEnd, deco: variableMark });
      }

      // Footnote refs [^id]
      for (const m of text.matchAll(RE_FOOTNOTE_REF)) {
        const matchStart = lineStart + m.index!;
        const matchEnd = matchStart + m[0].length;
        marks.push({
          from: matchStart,
          to: matchEnd,
          deco: footnoteRefMark,
        });
      }

      pos = line.to + 1;
    }
  }

  // Sort marks by position (required by RangeSetBuilder).
  marks.sort((a, b) => a.from - b.from || a.to - b.to);

  return buildDecorationsOrdered(view, marks);
}

/**
 * Single-pass builder that emits line and mark decorations in
 * strict document order.
 */
function buildDecorationsOrdered(
  view: EditorView,
  marks: { from: number; to: number; deco: Decoration }[],
): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  const lineDecos: { pos: number; deco: Decoration }[] = [];

  let inCodeBlock = false;
  let inFrontmatter = false;
  let isFirstLine = true;

  for (const { from, to } of view.visibleRanges) {
    let pos = from;
    while (pos <= to) {
      const line = view.state.doc.lineAt(pos);
      const text = line.text;

      // Frontmatter
      if (isFirstLine && /^---\s*$/.test(text)) {
        inFrontmatter = true;
        isFirstLine = false;
        pos = line.to + 1;
        continue;
      }
      isFirstLine = false;

      if (inFrontmatter) {
        if (/^---\s*$/.test(text)) {
          inFrontmatter = false;
        }
        pos = line.to + 1;
        continue;
      }

      // Code fence tracking
      if (/^```/.test(text)) {
        inCodeBlock = !inCodeBlock;
        pos = line.to + 1;
        continue;
      }
      if (inCodeBlock) {
        pos = line.to + 1;
        continue;
      }

      // Headings
      const headingMatch = text.match(RE_HEADING);
      if (headingMatch) {
        const level = headingMatch[1].length;
        if (level >= 1 && level <= 6) {
          lineDecos.push({ pos: line.from, deco: headingLineDecos[level] });
        }
      }

      // Directive open
      if (RE_DIRECTIVE_OPEN.test(text) && !RE_DIRECTIVE_CLOSE.test(text)) {
        lineDecos.push({ pos: line.from, deco: directiveOpenDeco });
      }

      // Directive close
      if (RE_DIRECTIVE_CLOSE.test(text) && !RE_DIRECTIVE_OPEN.test(text)) {
        lineDecos.push({ pos: line.from, deco: directiveCloseDeco });
      }

      // Page break
      if (RE_PAGE_BREAK.test(text)) {
        lineDecos.push({ pos: line.from, deco: pageBreakDeco });
      }

      // Thematic break
      if (RE_THEMATIC_BREAK.test(text)) {
        lineDecos.push({ pos: line.from, deco: thematicBreakDeco });
      }

      // Blockquote
      if (RE_BLOCKQUOTE.test(text)) {
        lineDecos.push({ pos: line.from, deco: blockquoteDeco });
      }

      // Column separator
      if (RE_COLUMN_SEP.test(text)) {
        lineDecos.push({ pos: line.from, deco: columnSepDeco });
      }

      pos = line.to + 1;
    }
  }

  // Merge line decos and mark decos in document order.
  // Line decos: from = to = line.from  (added via builder.add(pos, pos, deco))
  // Mark decos: from < to               (added via builder.add(from, to, deco))
  // Both arrays are already sorted by position.

  let li = 0;
  let mi = 0;

  while (li < lineDecos.length || mi < marks.length) {
    const linePos = li < lineDecos.length ? lineDecos[li].pos : Infinity;
    const markFrom = mi < marks.length ? marks[mi].from : Infinity;

    if (linePos <= markFrom) {
      builder.add(linePos, linePos, lineDecos[li].deco);
      li++;
    } else {
      builder.add(marks[mi].from, marks[mi].to, marks[mi].deco);
      mi++;
    }
  }

  return builder.finish();
}

// ─── ViewPlugin ─────────────────────────────────────────────

/**
 * CodeMirror 6 ViewPlugin that applies ZagMark decorations for
 * partial WYSIWYG rendering.
 *
 * Usage:
 * ```ts
 * import { zagmarkDecorations } from "./zagmark-decorations.js";
 * const view = new EditorView({ extensions: [zagmarkDecorations] });
 * ```
 */
export const zagmarkDecorations = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = buildDecorations(view);
    }

    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged) {
        this.decorations = buildDecorations(update.view);
      }
    }
  },
  {
    decorations: (v) => v.decorations,
  },
);
