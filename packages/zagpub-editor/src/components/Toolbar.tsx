import type { ThemeName } from "@zagmark/themes";
import { THEME_NAMES } from "@zagmark/themes";

interface ToolbarProps {
  onFormat: (prefix: string, suffix: string) => void;
  onInsert: (text: string) => void;
  theme: ThemeName;
  onThemeChange: (theme: ThemeName) => void;
  onAiClick?: () => void;
  onCssToggle: () => void;
  cssVisible: boolean;
  onExport?: () => void;
}

interface ToolbarButton {
  label: string;
  title: string;
  type: "format" | "insert" | "custom";
  prefix?: string;
  suffix?: string;
  insertText?: string;
  handler?: () => void;
}

const BUTTONS: ToolbarButton[] = [
  { label: "B", title: "Bold", type: "format", prefix: "**", suffix: "**" },
  { label: "I", title: "Italic", type: "format", prefix: "*", suffix: "*" },
  { label: "S", title: "Strikethrough", type: "format", prefix: "~~", suffix: "~~" },
  { label: "</>", title: "Inline code", type: "format", prefix: "`", suffix: "`" },
  { label: "Link", title: "Insert link", type: "insert", insertText: "[link text](https://)" },
  { label: "Img", title: "Insert image", type: "insert", insertText: "![alt text](image.png)" },
];

const DIRECTIVE_BUTTONS: ToolbarButton[] = [
  {
    label: "Section",
    title: "Insert section",
    type: "insert",
    insertText: "\n::: section.name\n\n:::\n",
  },
  {
    label: "Columns",
    title: "Insert columns",
    type: "insert",
    insertText: "\n::: columns(2)\nLeft column\n|||\nRight column\n:::\n",
  },
  {
    label: "Contact",
    title: "Insert contact bar",
    type: "insert",
    insertText: "\n::: contact\nName | email@example.com | (555) 000-0000\n:::\n",
  },
  {
    label: "Note",
    title: "Insert callout note",
    type: "insert",
    insertText: "\n::: note\nImportant information here.\n:::\n",
  },
  {
    label: "===",
    title: "Page break",
    type: "insert",
    insertText: "\n===\n",
  },
  {
    label: "---",
    title: "Divider",
    type: "insert",
    insertText: "\n---\n",
  },
];

const buttonStyle: React.CSSProperties = {
  padding: "4px 10px",
  border: "1px solid #d1d5db",
  borderRadius: "4px",
  background: "#fff",
  cursor: "pointer",
  fontSize: "13px",
  fontFamily: "system-ui, sans-serif",
  lineHeight: "1.4",
};

const activeStyle: React.CSSProperties = {
  ...buttonStyle,
  background: "#e0e7ff",
  borderColor: "#818cf8",
};

const separatorStyle: React.CSSProperties = {
  width: "1px",
  height: "20px",
  background: "#d1d5db",
  margin: "0 4px",
};

export function Toolbar({
  onFormat,
  onInsert,
  theme,
  onThemeChange,
  onAiClick,
  onCssToggle,
  cssVisible,
  onExport,
}: ToolbarProps) {
  return (
    <div
      className="zm-toolbar"
      style={{
        display: "flex",
        alignItems: "center",
        gap: "4px",
        padding: "6px 8px",
        borderBottom: "1px solid #e5e7eb",
        background: "#f9fafb",
        flexWrap: "wrap",
      }}
    >
      {/* Formatting buttons */}
      {BUTTONS.map((btn) => (
        <button
          key={btn.label}
          title={btn.title}
          style={{
            ...buttonStyle,
            fontWeight: btn.label === "B" ? 700 : undefined,
            fontStyle: btn.label === "I" ? "italic" : undefined,
            textDecoration: btn.label === "S" ? "line-through" : undefined,
            fontFamily: btn.label === "</>" ? "monospace" : undefined,
          }}
          onClick={() => {
            if (btn.type === "format") onFormat(btn.prefix!, btn.suffix!);
            if (btn.type === "insert") onInsert(btn.insertText!);
          }}
        >
          {btn.label}
        </button>
      ))}

      <div style={separatorStyle} />

      {/* Directive buttons */}
      {DIRECTIVE_BUTTONS.map((btn) => (
        <button
          key={btn.label}
          title={btn.title}
          style={buttonStyle}
          onClick={() => onInsert(btn.insertText!)}
        >
          {btn.label}
        </button>
      ))}

      <div style={separatorStyle} />

      {/* Theme selector */}
      <select
        title="Select theme"
        value={theme}
        onChange={(e) => onThemeChange(e.target.value as ThemeName)}
        style={{
          ...buttonStyle,
          appearance: "auto",
          paddingRight: "24px",
        }}
      >
        {THEME_NAMES.map((t) => (
          <option key={t} value={t}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </option>
        ))}
      </select>

      {/* CSS toggle */}
      <button
        title="Toggle CSS panel"
        style={cssVisible ? activeStyle : buttonStyle}
        onClick={onCssToggle}
      >
        CSS
      </button>

      {/* AI button */}
      {onAiClick && (
        <button
          title="AI-assisted CSS editing"
          style={buttonStyle}
          onClick={onAiClick}
        >
          AI ✦
        </button>
      )}

      {/* Export */}
      {onExport && (
        <>
          <div style={{ flex: 1 }} />
          <button
            title="Export PDF"
            style={{
              ...buttonStyle,
              background: "#4f46e5",
              color: "#fff",
              borderColor: "#4338ca",
            }}
            onClick={onExport}
          >
            Export PDF
          </button>
        </>
      )}
    </div>
  );
}
