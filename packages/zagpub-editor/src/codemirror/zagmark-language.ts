/**
 * ZagMark language definition for CodeMirror 6.
 *
 * Uses StreamLanguage (stream-parser adapter) since we don't have a
 * Lezer grammar for ZagMark.  Provides syntax highlighting for all
 * ZagMark constructs — frontmatter, headings, inline formatting,
 * directives, variables, links, images, code fences, etc.
 */

import {
  StreamLanguage,
  LanguageSupport,
  type StreamParser,
  type StringStream,
} from "@codemirror/language";

// ─── State machine ──────────────────────────────────────────

interface ZagMarkState {
  /** Current block-level context */
  block:
    | "normal"
    | "frontmatter"
    | "codeBlock"
    | "directive";
  /** Code-fence language (if any) */
  codeLang: string | null;
  /** Whether the very first line has been consumed */
  firstLine: boolean;
  /** Inline formatting state */
  bold: boolean;
  italic: boolean;
  strike: boolean;
  code: boolean;
}

function startState(): ZagMarkState {
  return {
    block: "normal",
    firstLine: true,
    codeLang: null,
    bold: false,
    italic: false,
    strike: false,
    code: false,
  };
}

function copyState(state: ZagMarkState): ZagMarkState {
  return { ...state };
}

// ─── Token function ─────────────────────────────────────────

function token(stream: StringStream, state: ZagMarkState): string | null {
  // ── Frontmatter ───────────────────────────────────────

  // Opening --- at the very start of the document
  if (stream.sol() && state.firstLine && state.block === "normal") {
    state.firstLine = false;
    if (stream.match(/^---\s*$/)) {
      state.block = "frontmatter";
      return "meta";
    }
  }

  // Once past the first line, never re-enter firstLine logic
  if (state.firstLine) {
    state.firstLine = false;
  }

  // Inside frontmatter block
  if (state.block === "frontmatter") {
    if (stream.sol() && stream.match(/^---\s*$/)) {
      state.block = "normal";
      return "meta";
    }
    stream.skipToEnd();
    return "meta";
  }

  // ── Code block ────────────────────────────────────────

  if (state.block === "codeBlock") {
    if (stream.sol() && stream.match(/^```\s*$/)) {
      state.block = "normal";
      state.codeLang = null;
      return "monospace";
    }
    stream.skipToEnd();
    return "monospace";
  }

  // Start of code block
  if (stream.sol() && stream.match(/^```(\w*)\s*$/)) {
    state.block = "codeBlock";
    return "monospace";
  }

  // ── Line-level tokens (must be at sol) ────────────────

  if (stream.sol()) {
    // Page break ===
    if (stream.match(/^={3,}\s*$/)) {
      return "contentSeparator";
    }

    // Thematic break --- (not frontmatter — already handled above)
    if (stream.match(/^-{3,}\s*$/)) {
      return "contentSeparator";
    }

    // Headings # through ######
    if (stream.match(/^#{1,6}\s/)) {
      stream.skipToEnd();
      return "heading";
    }

    // Directive open: ::: name.class(params)
    if (stream.match(/^:::\s*[a-zA-Z][\w.-]*(?:\([^)]*\))?\s*$/)) {
      return "keyword";
    }

    // Directive close: :::
    if (stream.match(/^:::\s*$/)) {
      return "keyword";
    }

    // Column separator |||
    if (stream.match(/^\|\|\|\s*$/)) {
      return "keyword";
    }

    // Blockquote > (consume only the `> ` prefix)
    if (stream.match(/^>\s?/)) {
      return "quote";
    }

    // Unordered list marker: - or *
    if (stream.match(/^[-*]\s+/)) {
      return "list";
    }

    // Ordered list marker: 1.
    if (stream.match(/^\d+\.\s+/)) {
      return "list";
    }

    // Footnote definition [^id]:
    if (stream.match(/^\[\^[a-zA-Z0-9_-]+\]:\s*/)) {
      return "link";
    }
  }

  // ── Inline tokens ─────────────────────────────────────

  // Variable {{name}}
  if (stream.match(/^\{\{[^}]+\}\}/)) {
    return "variableName";
  }

  // Inline class {.class}
  if (stream.match(/^\{\.[\w-]+\}/)) {
    return "className";
  }

  // Footnote ref [^id]
  if (stream.match(/^\[\^[a-zA-Z0-9_-]+\]/)) {
    return "link";
  }

  // Image ![alt](url)
  if (stream.match(/^!\[[^\]]*\]\([^)]*\)/)) {
    return "url";
  }

  // Link [text](url) — we highlight the whole thing and rely on
  // the decoration plugin for finer-grained styling
  if (stream.peek() === "[" && !stream.match(/^\[\^/, false)) {
    // Attempt to match [text](url)
    const linkMatch = stream.match(/^\[([^\]]*)\]\(([^)]*)\)/);
    if (linkMatch) {
      return "link";
    }
  }

  // Bold **...**
  if (stream.match("**", true)) {
    if (state.bold) {
      state.bold = false;
      return "strong";
    }
    state.bold = true;
    return "strong";
  }

  // Strikethrough ~~...~~
  if (stream.match("~~", true)) {
    if (state.strike) {
      state.strike = false;
      return "strikethrough";
    }
    state.strike = true;
    return "strikethrough";
  }

  // Italic *...* (single, not part of **)
  if (stream.peek() === "*" && !stream.match("**", false)) {
    stream.next();
    if (state.italic) {
      state.italic = false;
      return "emphasis";
    }
    state.italic = true;
    return "emphasis";
  }

  // Inline code `...`
  if (stream.peek() === "`") {
    stream.next();
    if (state.code) {
      state.code = false;
      return "monospace";
    }
    state.code = true;
    return "monospace";
  }

  // Inside formatting spans — style the content appropriately
  if (state.bold) {
    stream.next();
    return "strong";
  }
  if (state.italic) {
    stream.next();
    return "emphasis";
  }
  if (state.strike) {
    stream.next();
    return "strikethrough";
  }
  if (state.code) {
    stream.next();
    return "monospace";
  }

  // Default: advance one character, no special style
  stream.next();
  return null;
}

// ─── Stream parser definition ───────────────────────────────

const zagmarkStreamParser: StreamParser<ZagMarkState> = {
  name: "zagmark",
  startState,
  copyState,
  token,
  languageData: {
    commentTokens: { block: { open: "<!--", close: "-->" } },
  },
};

// ─── Public exports ─────────────────────────────────────────

const zagmarkStreamLanguage = StreamLanguage.define(zagmarkStreamParser);

/**
 * CodeMirror 6 LanguageSupport for ZagMark.
 *
 * Usage:
 * ```ts
 * import { zagmarkLanguage } from "./zagmark-language.js";
 * const view = new EditorView({ extensions: [zagmarkLanguage] });
 * ```
 */
export const zagmarkLanguage = new LanguageSupport(zagmarkStreamLanguage);
