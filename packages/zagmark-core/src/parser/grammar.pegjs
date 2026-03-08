// ZagMark Grammar Reference (informational — not used at runtime)
//
// This file documents the ZagMark grammar in PEG notation for reference.
// The actual parser is a hand-rolled recursive descent parser in parser.ts,
// which handles the context-sensitive nature of markdown-like syntax more
// robustly than a PEG grammar can.
//
// ─── Block elements ──────────────────────────────────────────
//
// Document       ← Block*
// Block          ← PageBreak / ThematicBreak / Heading / CodeBlock
//                 / Directive / Blockquote / Table / FootnoteDef
//                 / List / Paragraph
//
// PageBreak      ← "===" "="* EOL
// ThematicBreak  ← "---" "-"* EOL
// Heading        ← "#"{1,6} SP InlineLine EOL
// CodeBlock      ← "```" lang? EOL (!("```" EOL) .)* "```" EOL
// Directive      ← ":::" SP? Name ("." Class)? ("(" Params ")")? EOL
//                   DirectiveBody
//                   ":::" EOL
// Blockquote     ← ("> " InlineLine EOL)+
// Table          ← TableRow EOL TableSep EOL (TableRow EOL)*
// FootnoteDef    ← "[^" id "]:" SP InlineLine EOL
// List           ← ListItem+
// Paragraph      ← InlineLine (EOL InlineLine)* EOL
//
// ─── Inline elements ─────────────────────────────────────────
//
// InlineElement  ← Variable / InlineClass / FootnoteRef / Image
//                 / Link / Bold / Italic / Strikethrough
//                 / InlineCode / HardBreak / Text
//
// Variable       ← "{{" name "}}"
// InlineClass    ← "[" Inline+ "]" "{." class "}"
// FootnoteRef    ← "[^" id "]"
// Image          ← "![" alt "](" url ")"
// Link           ← "[" Inline+ "](" url ")"
// Bold           ← "**" Inline+ "**"
// Italic         ← "*" Inline+ "*"
// Strikethrough  ← "~~" Inline+ "~~"
// InlineCode     ← "`" [^`]+ "`"
// HardBreak      ← "\\" EOL
