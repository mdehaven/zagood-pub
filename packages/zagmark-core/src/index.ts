// @zagmark/core — ZagMark markup language parser, AST, and compiler

export { parse } from "./parser/parser.js";
export { parseFrontmatter } from "./parser/frontmatter.js";
export { parseInline } from "./parser/parser.js";
export { compileHtml } from "./compiler/html.js";
export type { CompileOptions } from "./compiler/html.js";
export { compileCss } from "./compiler/css.js";

// Re-export all AST types
export type {
  // Document
  Document,
  Frontmatter,
  PageConfig,
  HeaderFooterConfig,
  // Block nodes
  BlockNode,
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
  // Inline nodes
  InlineNode,
  TextNode,
  BoldNode,
  ItalicNode,
  StrikethroughNode,
  InlineCodeNode,
  LinkNode,
  ImageNode,
  FootnoteRefNode,
  InlineClassNode,
  VariableNode,
  LineBreakNode,
} from "./ast/types.js";
