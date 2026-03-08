import type { ThemeName } from "@zagmark/themes";
import type { ZagPubAIAdapter } from "@zagpub/ai";

export interface ZagMarkEditorProps {
  /** Initial ZagMark source */
  defaultValue?: string;
  /** Theme name from @zagmark/themes */
  theme?: ThemeName;
  /** AI adapter for CSS assist (from @zagpub/ai) */
  aiAdapter?: ZagPubAIAdapter;
  /** Called when source changes */
  onChange?: (source: string) => void;
  /** Called when user requests PDF export */
  onExport?: (source: string, customCss: string) => void;
  /** Custom CSS to start with */
  defaultCss?: string;
  /** Editor height (default: "600px") */
  height?: string | number;
}

export interface ToolbarAction {
  label: string;
  icon: string;
  title: string;
  action: "wrap" | "insert" | "custom";
  /** For wrap: prefix/suffix to wrap selection */
  prefix?: string;
  suffix?: string;
  /** For insert: text to insert at cursor */
  insertText?: string;
}
