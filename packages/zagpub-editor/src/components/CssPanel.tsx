import { useRef, useEffect } from "react";
import { EditorView, keymap } from "@codemirror/view";
import { EditorState } from "@codemirror/state";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { css } from "@codemirror/lang-css";

interface CssPanelProps {
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
}

export function CssPanel({ value, onChange, visible }: CssPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!containerRef.current || !visible) return;

    // Destroy existing view if any
    viewRef.current?.destroy();

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        onChangeRef.current(update.state.doc.toString());
      }
    });

    const state = EditorState.create({
      doc: value,
      extensions: [
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        css(),
        updateListener,
        EditorView.lineWrapping,
        EditorView.theme({
          "&": { fontSize: "12px" },
          ".cm-content": { fontFamily: "'JetBrains Mono', 'Fira Code', monospace" },
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: containerRef.current,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className="zm-css-panel"
      style={{
        borderTop: "1px solid #e5e7eb",
        height: "180px",
        overflow: "auto",
      }}
    >
      <div
        style={{
          padding: "4px 8px",
          fontSize: "11px",
          fontWeight: 600,
          color: "#6b7280",
          background: "#f9fafb",
          borderBottom: "1px solid #e5e7eb",
          textTransform: "uppercase",
          letterSpacing: "0.05em",
        }}
      >
        Custom CSS
      </div>
      <div ref={containerRef} style={{ height: "calc(100% - 28px)" }} />
    </div>
  );
}
