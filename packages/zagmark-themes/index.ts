import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
// Resolve to the package root's src/ dir — works from both source and dist/
const themesDir = join(__dirname, "..", "src");

export type ThemeName = "classic" | "modern" | "minimal";

export const THEME_NAMES: ThemeName[] = ["classic", "modern", "minimal"];

/** Get the filesystem path to a theme CSS file. */
export function getThemePath(name: ThemeName): string {
  return join(themesDir, `${name}.css`);
}

/** Read and return the CSS content of a bundled theme. */
export function loadTheme(name: ThemeName): string {
  return readFileSync(getThemePath(name), "utf-8");
}
