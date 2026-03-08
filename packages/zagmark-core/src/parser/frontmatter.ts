import yaml from "js-yaml";
import type { Frontmatter } from "../ast/types.js";

/**
 * Regex that matches a YAML frontmatter block delimited by `---` at the very
 * start of the source string.  The opening `---` must be the first line, and
 * the closing `---` must appear on its own line.
 *
 * Captures:
 *   [1] — the raw YAML content between the delimiters
 *   [2] — everything after the closing delimiter (the body)
 */
const FRONTMATTER_RE = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/;

const DEFAULT_FRONTMATTER: Frontmatter = {};

/**
 * Parses optional YAML frontmatter from the beginning of a ZagMark source
 * string.
 *
 * If the source begins with a `---` delimiter, the YAML between the opening
 * and closing `---` lines is parsed and returned as a typed {@link Frontmatter}
 * object.  The remaining content after the closing delimiter is returned as
 * `body`.
 *
 * If no frontmatter block is detected, a default (empty) frontmatter object is
 * returned and the entire source is passed through as the body.
 */
export function parseFrontmatter(source: string): {
  frontmatter: Frontmatter;
  body: string;
} {
  const match = FRONTMATTER_RE.exec(source);

  if (!match) {
    return { frontmatter: { ...DEFAULT_FRONTMATTER }, body: source };
  }

  const rawYaml = match[1];
  const body = match[2];

  let parsed: unknown;
  try {
    parsed = yaml.load(rawYaml);
  } catch {
    // If the YAML is malformed, treat it as if no frontmatter was present.
    return { frontmatter: { ...DEFAULT_FRONTMATTER }, body: source };
  }

  // `yaml.load` returns `undefined` for an empty document and may return
  // scalars or arrays for non-mapping YAML.  Only plain objects qualify as
  // valid frontmatter.
  if (parsed === null || parsed === undefined || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { frontmatter: { ...DEFAULT_FRONTMATTER }, body: source };
  }

  return {
    frontmatter: parsed as Frontmatter,
    body,
  };
}
