import type { Document } from "@zagmark/core";

// ─── Request / Response ─────────────────────────────────────

export type AIRequestType = "css_assist" | "content_generate" | "content_edit";

export interface AIRequestContext {
  /** What kind of AI operation is requested */
  type: AIRequestType;
  /** The user's natural-language prompt */
  prompt: string;
  /** Current custom CSS (for css_assist requests) */
  currentCss?: string;
  /** Current ZagMark source */
  currentSource?: string;
  /** Parsed document AST (for context-aware generation) */
  documentAst?: Document;
}

export interface AIResponse {
  /** Generated CSS, ZagMark content, or edited content */
  content: string;
  /** Token usage from the AI call */
  usage?: AIUsage;
}

export interface AIUsage {
  inputTokens: number;
  outputTokens: number;
  /** Estimated cost in USD */
  estimatedCost: number;
}

// ─── Adapter interface ──────────────────────────────────────

export interface ZagPubAIAdapter {
  /**
   * Check whether the consumer allows this AI request.
   * Consumers can use this for budget checks, token balance, rate limiting, etc.
   * Return `false` to block the request.
   */
  canRequest(context: AIRequestContext): Promise<boolean>;

  /**
   * Execute an AI request and return the generated content.
   */
  request(context: AIRequestContext): Promise<AIResponse>;

  /**
   * Called after a request completes successfully.
   * Consumers can use this to log usage, debit tokens, update budgets, etc.
   */
  onComplete?(context: AIRequestContext, usage: AIUsage): Promise<void>;
}

// ─── Claude adapter options ─────────────────────────────────

export interface ClaudeAdapterOptions {
  /** Anthropic API key */
  apiKey: string;
  /** Model to use (default: claude-sonnet-4-20250514) */
  model?: string;
  /** Max tokens for the response (default: 2048) */
  maxTokens?: number;
}
