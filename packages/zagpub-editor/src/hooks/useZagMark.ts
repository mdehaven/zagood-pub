import { useState, useCallback, useRef, useEffect } from "react";
import { parse, compileHtml } from "@zagmark/core";
import { loadTheme, type ThemeName } from "@zagmark/themes";
import type { Document } from "@zagmark/core";

interface UseZagMarkOptions {
  defaultValue?: string;
  theme?: ThemeName;
  defaultCss?: string;
  onChange?: (source: string) => void;
}

interface UseZagMarkReturn {
  source: string;
  setSource: (value: string) => void;
  html: string;
  document: Document | null;
  customCss: string;
  setCustomCss: (css: string) => void;
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
  error: string | null;
}

const DEBOUNCE_MS = 300;

export function useZagMark(options: UseZagMarkOptions = {}): UseZagMarkReturn {
  const [source, setSourceState] = useState(options.defaultValue ?? "");
  const [customCss, setCustomCss] = useState(options.defaultCss ?? "");
  const [theme, setTheme] = useState<ThemeName>(options.theme ?? "modern");
  const [html, setHtml] = useState("");
  const [document, setDocument] = useState<Document | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const compile = useCallback(
    (src: string, themeName: ThemeName, css: string) => {
      try {
        const doc = parse(src);
        let themeCss: string | undefined;
        try {
          themeCss = loadTheme(themeName);
        } catch {
          // Theme loading may fail in browser — themes can be bundled separately
        }

        let compiled = compileHtml(doc, { standalone: true, themeCss });

        if (css) {
          compiled = compiled.replace(
            "</head>",
            `  <style>\n${css}\n</style>\n</head>`,
          );
        }

        setDocument(doc);
        setHtml(compiled);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Parse error");
      }
    },
    [],
  );

  const setSource = useCallback(
    (value: string) => {
      setSourceState(value);
      options.onChange?.(value);

      // Debounce compilation
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        compile(value, theme, customCss);
      }, DEBOUNCE_MS);
    },
    [compile, theme, customCss, options.onChange],
  );

  // Recompile when theme or CSS changes
  useEffect(() => {
    compile(source, theme, customCss);
  }, [theme, customCss]);

  // Initial compile
  useEffect(() => {
    compile(source, theme, customCss);
  }, []);

  return {
    source,
    setSource,
    html,
    document,
    customCss,
    setCustomCss,
    theme,
    setTheme,
    error,
  };
}
