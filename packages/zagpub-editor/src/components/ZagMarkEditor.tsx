import { useState, useCallback, useRef } from "react";
import { EditorView } from "@codemirror/view";
import { EditorPane, applyFormatting, insertAtCursor } from "./EditorPane.js";
import { PreviewPane } from "./PreviewPane.js";
import { Toolbar } from "./Toolbar.js";
import { CssPanel } from "./CssPanel.js";
import { AiAssistDialog } from "./AiAssistDialog.js";
import { useZagMark } from "../hooks/useZagMark.js";
import type { ZagMarkEditorProps } from "../types.js";

export function ZagMarkEditor({
  defaultValue = "",
  theme: initialTheme = "modern",
  aiAdapter,
  onChange,
  onExport,
  defaultCss = "",
  height = "600px",
}: ZagMarkEditorProps) {
  const {
    source,
    setSource,
    html,
    customCss,
    setCustomCss,
    theme,
    setTheme,
    error,
  } = useZagMark({
    defaultValue,
    theme: initialTheme,
    defaultCss,
    onChange,
  });

  const [cssVisible, setCssVisible] = useState(false);
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const editorViewRef = useRef<EditorView | null>(null);

  // Get the CodeMirror EditorView from the EditorPane DOM
  const getEditorView = useCallback((): EditorView | null => {
    const container = document.querySelector(".zm-editor-pane .cm-editor");
    if (!container) return null;
    return (container as any).cmView?.view ?? null;
  }, []);

  const handleFormat = useCallback(
    (prefix: string, suffix: string) => {
      const view = getEditorView();
      if (view) applyFormatting(view, prefix, suffix);
    },
    [getEditorView],
  );

  const handleInsert = useCallback(
    (text: string) => {
      const view = getEditorView();
      if (view) insertAtCursor(view, text);
    },
    [getEditorView],
  );

  const handleExport = onExport
    ? () => onExport(source, customCss)
    : undefined;

  const handleAiApplyCss = useCallback(
    (generatedCss: string) => {
      // Append AI-generated CSS to existing custom CSS
      const newCss = customCss
        ? `${customCss}\n\n/* AI-generated */\n${generatedCss}`
        : generatedCss;
      setCustomCss(newCss);
      setCssVisible(true);
    },
    [customCss, setCustomCss],
  );

  const heightValue = typeof height === "number" ? `${height}px` : height;

  return (
    <div
      className="zm-editor"
      style={{
        height: heightValue,
        display: "flex",
        flexDirection: "column",
        border: "1px solid #e5e7eb",
        borderRadius: "8px",
        overflow: "hidden",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Toolbar */}
      <Toolbar
        onFormat={handleFormat}
        onInsert={handleInsert}
        theme={theme}
        onThemeChange={setTheme}
        onAiClick={aiAdapter ? () => setAiDialogOpen(true) : undefined}
        onCssToggle={() => setCssVisible((v) => !v)}
        cssVisible={cssVisible}
        onExport={handleExport}
      />

      {/* Main content area */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* Left: Editor + CSS Panel */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            minWidth: 0,
            borderRight: "1px solid #e5e7eb",
          }}
        >
          <div style={{ flex: 1, overflow: "hidden" }}>
            <EditorPane value={source} onChange={setSource} />
          </div>
          <CssPanel
            value={customCss}
            onChange={setCustomCss}
            visible={cssVisible}
          />
        </div>

        {/* Right: Preview */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <PreviewPane html={html} error={error} />
        </div>
      </div>

      {/* AI Dialog */}
      {aiDialogOpen && aiAdapter && (
        <AiAssistDialog
          adapter={aiAdapter}
          currentCss={customCss}
          currentSource={source}
          onApplyCss={handleAiApplyCss}
          onClose={() => setAiDialogOpen(false)}
        />
      )}
    </div>
  );
}
