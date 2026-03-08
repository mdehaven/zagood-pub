import { useState, useCallback } from "react";
import type { ZagPubAIAdapter, AIRequestContext } from "@zagpub/ai";

interface AiAssistDialogProps {
  adapter: ZagPubAIAdapter;
  currentCss: string;
  currentSource: string;
  onApplyCss: (css: string) => void;
  onClose: () => void;
}

export function AiAssistDialog({
  adapter,
  currentCss,
  currentSource,
  onApplyCss,
  onClose,
}: AiAssistDialogProps) {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = useCallback(async () => {
    if (!prompt.trim()) return;

    const context: AIRequestContext = {
      type: "css_assist",
      prompt: prompt.trim(),
      currentCss,
      currentSource,
    };

    setLoading(true);
    setError(null);
    setResult("");

    try {
      const canProceed = await adapter.canRequest(context);
      if (!canProceed) {
        setError("AI request not allowed. Check your token balance or budget.");
        return;
      }

      const response = await adapter.request(context);
      setResult(response.content);

      if (response.usage && adapter.onComplete) {
        await adapter.onComplete(context, response.usage);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI request failed");
    } finally {
      setLoading(false);
    }
  }, [prompt, adapter, currentCss, currentSource]);

  const handleApply = useCallback(() => {
    onApplyCss(result);
    onClose();
  }, [result, onApplyCss, onClose]);

  return (
    <div
      className="zm-ai-dialog-overlay"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.4)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="zm-ai-dialog"
        style={{
          background: "#fff",
          borderRadius: "8px",
          width: "560px",
          maxHeight: "80vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid #e5e7eb",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>
            AI CSS Assistant
          </h3>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              fontSize: "20px",
              cursor: "pointer",
              color: "#6b7280",
              padding: "4px",
            }}
          >
            x
          </button>
        </div>

        {/* Prompt input */}
        <div style={{ padding: "16px 20px" }}>
          <label
            style={{
              display: "block",
              fontSize: "13px",
              fontWeight: 500,
              marginBottom: "6px",
              color: "#374151",
            }}
          >
            Describe the CSS change you want:
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='e.g. "Make headings navy blue with more spacing" or "Add a subtle shadow to the contact bar"'
            rows={3}
            style={{
              width: "100%",
              padding: "10px",
              border: "1px solid #d1d5db",
              borderRadius: "6px",
              fontSize: "14px",
              fontFamily: "system-ui, sans-serif",
              resize: "vertical",
              boxSizing: "border-box",
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                handleSubmit();
              }
            }}
          />
          <button
            onClick={handleSubmit}
            disabled={loading || !prompt.trim()}
            style={{
              marginTop: "8px",
              padding: "8px 20px",
              background: loading ? "#9ca3af" : "#4f46e5",
              color: "#fff",
              border: "none",
              borderRadius: "6px",
              fontSize: "14px",
              fontWeight: 500,
              cursor: loading ? "wait" : "pointer",
            }}
          >
            {loading ? "Generating..." : "Generate CSS"}
          </button>
        </div>

        {/* Error */}
        {error && (
          <div
            style={{
              padding: "10px 20px",
              color: "#dc2626",
              fontSize: "13px",
              background: "#fef2f2",
              borderTop: "1px solid #fecaca",
            }}
          >
            {error}
          </div>
        )}

        {/* Result preview */}
        {result && (
          <div style={{ padding: "0 20px 16px", flex: 1, overflow: "auto" }}>
            <label
              style={{
                display: "block",
                fontSize: "13px",
                fontWeight: 500,
                marginBottom: "6px",
                color: "#374151",
              }}
            >
              Generated CSS:
            </label>
            <pre
              style={{
                background: "#f8f8fc",
                border: "1px solid #e0e0ef",
                borderRadius: "6px",
                padding: "12px",
                fontSize: "12px",
                fontFamily: "'JetBrains Mono', monospace",
                overflow: "auto",
                maxHeight: "200px",
                whiteSpace: "pre-wrap",
                margin: 0,
              }}
            >
              {result}
            </pre>
            <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
              <button
                onClick={handleApply}
                style={{
                  padding: "8px 20px",
                  background: "#059669",
                  color: "#fff",
                  border: "none",
                  borderRadius: "6px",
                  fontSize: "14px",
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                Apply CSS
              </button>
              <button
                onClick={() => setResult("")}
                style={{
                  padding: "8px 20px",
                  background: "#fff",
                  color: "#374151",
                  border: "1px solid #d1d5db",
                  borderRadius: "6px",
                  fontSize: "14px",
                  cursor: "pointer",
                }}
              >
                Discard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
