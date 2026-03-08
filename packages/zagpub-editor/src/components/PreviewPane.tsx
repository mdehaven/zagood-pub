import { useRef, useEffect } from "react";

interface PreviewPaneProps {
  html: string;
  error?: string | null;
}

export function PreviewPane({ html, error }: PreviewPaneProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    if (error) {
      const errorHtml = `<!DOCTYPE html>
<html><body style="font-family: system-ui; padding: 2em; color: #dc2626;">
  <h3>Parse Error</h3>
  <pre>${escapeHtml(error)}</pre>
</body></html>`;
      iframe.srcdoc = errorHtml;
      return;
    }

    // Preserve scroll position across updates
    const doc = iframe.contentDocument;
    const scrollTop = doc?.documentElement?.scrollTop ?? 0;

    iframe.srcdoc = html;

    // Restore scroll after content loads
    iframe.onload = () => {
      const newDoc = iframe.contentDocument;
      if (newDoc) {
        newDoc.documentElement.scrollTop = scrollTop;
      }
    };
  }, [html, error]);

  return (
    <iframe
      ref={iframeRef}
      className="zm-preview-pane"
      title="ZagMark Preview"
      sandbox="allow-same-origin"
      style={{
        width: "100%",
        height: "100%",
        border: "none",
        backgroundColor: "#fff",
      }}
    />
  );
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
