// ─── Frontmatter ────────────────────────────────────────────

export interface PageConfig {
  size: "letter" | "a4" | "legal" | string;
  orientation: "portrait" | "landscape";
  margins: string | { top: string; right: string; bottom: string; left: string };
}

export interface HeaderFooterConfig {
  left?: string;
  center?: string;
  right?: string;
}

export interface Frontmatter {
  title?: string;
  author?: string;
  date?: string;
  theme?: string;
  page?: PageConfig;
  header?: HeaderFooterConfig;
  footer?: HeaderFooterConfig;
  css?: string;
  [key: string]: unknown;
}

// ─── Inline nodes ───────────────────────────────────────────

export interface TextNode {
  type: "text";
  value: string;
}

export interface BoldNode {
  type: "bold";
  children: InlineNode[];
}

export interface ItalicNode {
  type: "italic";
  children: InlineNode[];
}

export interface StrikethroughNode {
  type: "strikethrough";
  children: InlineNode[];
}

export interface InlineCodeNode {
  type: "inlineCode";
  value: string;
}

export interface LinkNode {
  type: "link";
  url: string;
  children: InlineNode[];
}

export interface ImageNode {
  type: "image";
  url: string;
  alt: string;
}

export interface FootnoteRefNode {
  type: "footnoteRef";
  id: string;
}

export interface InlineClassNode {
  type: "inlineClass";
  className: string;
  children: InlineNode[];
}

export interface VariableNode {
  type: "variable";
  name: string;
}

export interface LineBreakNode {
  type: "lineBreak";
}

export type InlineNode =
  | TextNode
  | BoldNode
  | ItalicNode
  | StrikethroughNode
  | InlineCodeNode
  | LinkNode
  | ImageNode
  | FootnoteRefNode
  | InlineClassNode
  | VariableNode
  | LineBreakNode;

// ─── Block nodes ────────────────────────────────────────────

export interface HeadingNode {
  type: "heading";
  level: 1 | 2 | 3 | 4 | 5 | 6;
  children: InlineNode[];
}

export interface ParagraphNode {
  type: "paragraph";
  children: InlineNode[];
}

export interface BlockquoteNode {
  type: "blockquote";
  children: BlockNode[];
}

export interface ListNode {
  type: "list";
  ordered: boolean;
  start?: number;
  items: ListItemNode[];
}

export interface ListItemNode {
  type: "listItem";
  children: BlockNode[];
}

export interface CodeBlockNode {
  type: "codeBlock";
  language: string | null;
  value: string;
}

export interface TableNode {
  type: "table";
  headers: TableCellNode[];
  alignments: ("left" | "center" | "right" | null)[];
  rows: TableCellNode[][];
}

export interface TableCellNode {
  type: "tableCell";
  children: InlineNode[];
}

export interface ThematicBreakNode {
  type: "thematicBreak";
}

export interface PageBreakNode {
  type: "pageBreak";
}

export interface DirectiveNode {
  type: "directive";
  name: string;
  className: string | null;
  params: string[];
  children: BlockNode[];
}

export interface ColumnsNode {
  type: "columns";
  count: number;
  columns: BlockNode[][];
}

export interface ContactNode {
  type: "contact";
  items: InlineNode[][];
}

export interface FootnoteDefNode {
  type: "footnoteDef";
  id: string;
  children: InlineNode[];
}

export type BlockNode =
  | HeadingNode
  | ParagraphNode
  | BlockquoteNode
  | ListNode
  | CodeBlockNode
  | TableNode
  | ThematicBreakNode
  | PageBreakNode
  | DirectiveNode
  | ColumnsNode
  | ContactNode
  | FootnoteDefNode;

// ─── Document ───────────────────────────────────────────────

export interface Document {
  type: "document";
  frontmatter: Frontmatter;
  children: BlockNode[];
  footnotes: Map<string, FootnoteDefNode>;
}
