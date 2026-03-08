// @zagpub/ai — Pluggable AI adapter interface for ZagPub

export { createClaudeAdapter } from "./claude-adapter.js";

export type {
  ZagPubAIAdapter,
  AIRequestContext,
  AIRequestType,
  AIResponse,
  AIUsage,
  ClaudeAdapterOptions,
} from "./types.js";
