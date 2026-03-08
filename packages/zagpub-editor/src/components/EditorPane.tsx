import { useRef, useEffect } from "react";
import { EditorView, keymap } from "@codemirror/view";
import { EditorState } from "@codemirror/state";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { bracketMatching } from "@codemirror/language";
import { searchKeymap } from "@codemirror/search";
import { zagmarkLanguage } from "../codemirror/zagmark-language.js";
import { zagmarkDecorations } from "../codemirror/zagmark-decorations.js";
import { zagmarkEditorTheme } from "../codemirror/zagmark-theme.js";

interface EditorPaneProps {
  value: string;
  onChange: (value: string) => void;
}

export function EditorPane({ value, onChange }: EditorPaneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!containerRef.current) return;

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        onChangeRef.current(update.state.doc.toString());
      }
    });

    const state = EditorState.create({
      doc: value,
      extensions: [
        history(),
        bracketMatching(),
        keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap]),
        zagmarkLanguage,
        zagmarkDecorations,
        zagmarkEditorTheme,
        updateListener,
        EditorView.lineWrapping,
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
  }, []);

  // Sync external value changes (e.g., AI-generated content)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  return (
    <div
      ref={containerRef}
      className="zm-editor-pane"
      style={{ height: "100%", overflow: "auto" }}
    />
  );
}

/**
 * Apply a formatting action to the current CodeMirror selection.
 * Used by the Toolbar component.
 */
export function applyFormatting(
  view: EditorView,
  prefix: string,
  suffix: string,
): void {
  const { from, to } = view.state.selection.main;
  const selected = view.state.sliceDoc(from, to);
  const replacement = `${prefix}${selected || "text"}${suffix}`;

  view.dispatch({
    changes: { from, to, insert: replacement },
    selection: {
      anchor: from + prefix.length,
      head: from + prefix.length + (selected.length || 4),
    },
  });
  view.focus();
}

/**
 * Insert text at the current cursor position.
 */
export function insertAtCursor(view: EditorView, text: string): void {
  const { from } = view.state.selection.main;
  view.dispatch({
    changes: { from, insert: text },
    selection: { anchor: from + text.length },
  });
  view.focus();
}
