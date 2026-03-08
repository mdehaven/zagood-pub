import Anthropic from "@anthropic-ai/sdk";
import type {
  ZagPubAIAdapter,
  AIRequestContext,
  AIResponse,
  AIUsage,
  ClaudeAdapterOptions,
} from "./types.js";

const DEFAULT_MODEL = "claude-sonnet-4-20250514";
const DEFAULT_MAX_TOKENS = 2048;

// Rough cost per million tokens (Sonnet 4)
const INPUT_COST_PER_M = 3.0;
const OUTPUT_COST_PER_M = 15.0;

const SYSTEM_PROMPTS: Record<string, string> = {
  css_assist: `You are a CSS expert for ZagMark documents. ZagMark is a markup language for publishing that compiles to HTML with \`zm-\` prefixed CSS classes.

Key CSS classes in ZagMark:
- .zm-document — document body
- .zm-h1 through .zm-h6 — headings
- .zm-contact, .zm-contact-item, .zm-sep — contact bar
- .zm-columns, .zm-cols-{n}, .zm-col — multi-column layouts
- .zm-section — generic sections (with additional class from directive)
- .zm-table, th, td — tables
- .zm-codeblock — code blocks
- .zm-blockquote — blockquotes
- .zm-note — callout notes
- .zm-figure, figcaption — figures with captions
- .zm-list — lists
- .zm-divider — thematic breaks (hr)
- .zm-pagebreak — page breaks
- .zm-footnotes, .zm-fn-ref, .zm-fn-back — footnotes
- @page — CSS Paged Media rules (size, margins, headers/footers)

When the user asks for CSS changes, respond ONLY with the CSS code. No explanations, no markdown fences. Just raw CSS that can be applied directly.`,

  content_generate: `You are a content writer using ZagMark, a markup language similar to Markdown but designed for document publishing.

ZagMark syntax includes:
- Standard Markdown: # headings, **bold**, *italic*, - lists, [links](url), etc.
- Page breaks: ===
- Block directives: ::: section.name ... :::
- Columns: ::: columns(2) ... ||| ... :::
- Contact bars: ::: contact ... :::
- Inline classes: [text]{.class}
- Variables: {{frontmatter_key}}
- YAML frontmatter between --- delimiters

Respond ONLY with ZagMark content. No explanations, no extra formatting.`,

  content_edit: `You are an editor helping improve ZagMark documents. ZagMark is similar to Markdown but includes publishing features like page breaks (===), block directives (::: name ... :::), and YAML frontmatter.

When asked to edit content, respond ONLY with the modified ZagMark source. No explanations.`,
};

function estimateCost(usage: { inputTokens: number; outputTokens: number }): number {
  return (
    (usage.inputTokens / 1_000_000) * INPUT_COST_PER_M +
    (usage.outputTokens / 1_000_000) * OUTPUT_COST_PER_M
  );
}

function buildUserMessage(context: AIRequestContext): string {
  const parts: string[] = [context.prompt];

  if (context.currentCss) {
    parts.push(`\nCurrent CSS:\n\`\`\`css\n${context.currentCss}\n\`\`\``);
  }
  if (context.currentSource) {
    parts.push(
      `\nCurrent ZagMark source:\n\`\`\`\n${context.currentSource}\n\`\`\``,
    );
  }

  return parts.join("\n");
}

/**
 * Create a ZagPub AI adapter backed by the Anthropic Claude API.
 *
 * This is the default adapter for open-source users who provide their own API key.
 * Commercial consumers (like Jobregate) would implement their own adapter that
 * routes through their backend and handles token billing.
 */
export function createClaudeAdapter(
  options: ClaudeAdapterOptions,
): ZagPubAIAdapter {
  const client = new Anthropic({ apiKey: options.apiKey });
  const model = options.model ?? DEFAULT_MODEL;
  const maxTokens = options.maxTokens ?? DEFAULT_MAX_TOKENS;

  return {
    async canRequest(): Promise<boolean> {
      // Default adapter always allows — no budget management.
      // Consumers override this for token/cost gating.
      return true;
    },

    async request(context: AIRequestContext): Promise<AIResponse> {
      const systemPrompt = SYSTEM_PROMPTS[context.type] ?? SYSTEM_PROMPTS.css_assist;

      const response = await client.messages.create({
        model,
        max_tokens: maxTokens,
        system: systemPrompt,
        messages: [
          {
            role: "user",
            content: buildUserMessage(context),
          },
        ],
      });

      const content = response.content
        .filter((block) => block.type === "text")
        .map((block) => block.text)
        .join("");

      const usage: AIUsage = {
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
        estimatedCost: estimateCost({
          inputTokens: response.usage.input_tokens,
          outputTokens: response.usage.output_tokens,
        }),
      };

      return { content, usage };
    },
  };
}
