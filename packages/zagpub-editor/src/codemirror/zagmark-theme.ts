/**
 * ZagMark editor theme for CodeMirror 6.
 *
 * Styles the `zm-ed-*` CSS classes applied by the zagmark-decorations
 * plugin.  Uses EditorView.theme() so styles are scoped to the editor
 * instance and don't leak into the rest of the page.
 */

import { EditorView } from "@codemirror/view";

/**
 * CodeMirror 6 theme extension that styles ZagMark decorations.
 *
 * Usage:
 * ```ts
 * import { zagmarkEditorTheme } from "./zagmark-theme.js";
 * const view = new EditorView({ extensions: [zagmarkEditorTheme] });
 * ```
 */
export const zagmarkEditorTheme = EditorView.theme({
  // ─── Headings ───────────────────────────────────────────

  ".zm-ed-h1": {
    fontSize: "1.6em",
    fontWeight: "bold",
    lineHeight: "1.3",
  },
  ".zm-ed-h2": {
    fontSize: "1.4em",
    fontWeight: "bold",
    lineHeight: "1.3",
  },
  ".zm-ed-h3": {
    fontSize: "1.2em",
    fontWeight: "bold",
    lineHeight: "1.3",
  },
  ".zm-ed-h4": {
    fontSize: "1.1em",
    fontWeight: "bold",
    lineHeight: "1.3",
  },
  ".zm-ed-h5": {
    fontSize: "1.1em",
    fontWeight: "bold",
    lineHeight: "1.3",
  },
  ".zm-ed-h6": {
    fontSize: "1.1em",
    fontWeight: "bold",
    lineHeight: "1.3",
  },

  // ─── Directive blocks ─────────────────────────────────

  ".zm-ed-directive-open": {
    borderLeft: "3px solid #6366f1",
    backgroundColor: "rgba(99, 102, 241, 0.06)",
    paddingLeft: "8px",
    fontSize: "0.9em",
    fontFamily: "monospace",
    color: "#6366f1",
  },
  ".zm-ed-directive-close": {
    color: "#9ca3af",
    fontFamily: "monospace",
    fontSize: "0.9em",
  },

  // ─── Page break === ────────────────────────────────────

  ".zm-ed-page-break": {
    borderBottom: "2px dashed #d1d5db",
    paddingBottom: "4px",
    marginBottom: "4px",
    color: "#9ca3af",
    textAlign: "center",
  },

  // ─── Thematic break --- ───────────────────────────────

  ".zm-ed-thematic-break": {
    borderBottom: "1px solid #e5e7eb",
    paddingBottom: "4px",
    marginBottom: "4px",
    color: "#9ca3af",
    textAlign: "center",
  },

  // ─── Blockquote ───────────────────────────────────────

  ".zm-ed-blockquote": {
    borderLeft: "3px solid #d1d5db",
    paddingLeft: "12px",
    color: "#6b7280",
    fontStyle: "italic",
  },

  // ─── Column separator ||| ─────────────────────────────

  ".zm-ed-column-sep": {
    textAlign: "center",
    color: "#9ca3af",
    background:
      "linear-gradient(#e5e7eb, #e5e7eb) left center / 40% 1px no-repeat," +
      "linear-gradient(#e5e7eb, #e5e7eb) right center / 40% 1px no-repeat",
  },

  // ─── Inline: bold ─────────────────────────────────────

  ".zm-ed-bold": {
    fontWeight: "bold",
  },

  // ─── Inline: italic ───────────────────────────────────

  ".zm-ed-italic": {
    fontStyle: "italic",
  },

  // ─── Inline: strikethrough ────────────────────────────

  ".zm-ed-strikethrough": {
    textDecoration: "line-through",
  },

  // ─── Inline: code ─────────────────────────────────────

  ".zm-ed-inline-code": {
    fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
    backgroundColor: "rgba(99, 102, 241, 0.08)",
    borderRadius: "3px",
    padding: "1px 4px",
    fontSize: "0.9em",
  },

  // ─── Inline: markers (dimmed delimiters) ──────────────

  ".zm-ed-marker": {
    opacity: "0.35",
    fontSize: "0.85em",
  },

  // ─── Inline: variables {{name}} ───────────────────────

  ".zm-ed-variable": {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    color: "#b45309",
    borderRadius: "3px",
    padding: "1px 4px",
    fontFamily: "monospace",
    fontSize: "0.9em",
    border: "1px solid rgba(245, 158, 11, 0.25)",
  },

  // ─── Inline: footnote refs ────────────────────────────

  ".zm-ed-footnote-ref": {
    verticalAlign: "super",
    fontSize: "0.75em",
    color: "#6366f1",
    cursor: "pointer",
  },
});
