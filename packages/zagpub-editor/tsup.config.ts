import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
  outDir: "dist",
  external: [
    "react",
    "react-dom",
    "react/jsx-runtime",
    "@zagmark/core",
    "@zagmark/themes",
    "@zagpub/ai",
  ],
  esbuildOptions(options) {
    options.jsx = "automatic";
  },
});
