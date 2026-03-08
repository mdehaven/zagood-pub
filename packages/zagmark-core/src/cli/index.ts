#!/usr/bin/env node

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { Command } from "commander";
import { parse } from "../parser/parser.js";
import { compileHtml } from "../compiler/html.js";

const program = new Command();

program
  .name("zagmark")
  .description("ZagMark markup language compiler")
  .version("0.1.0");

program
  .command("build")
  .description("Compile a .zm file to HTML")
  .argument("<file>", "ZagMark source file (.zm)")
  .option("-o, --output <path>", "Output file path (default: stdout)")
  .option("--no-standalone", "Output HTML fragment without document wrapper")
  .option("--theme <css>", "Path to a CSS theme file to inject")
  .action(
    (
      file: string,
      opts: { output?: string; standalone: boolean; theme?: string },
    ) => {
      const filePath = resolve(file);
      const source = readFileSync(filePath, "utf-8");

      let themeCss: string | undefined;
      if (opts.theme) {
        themeCss = readFileSync(resolve(opts.theme), "utf-8");
      }

      const doc = parse(source);
      const html = compileHtml(doc, {
        standalone: opts.standalone,
        themeCss,
      });

      if (opts.output) {
        writeFileSync(resolve(opts.output), html, "utf-8");
        console.log(`Written to ${opts.output}`);
      } else {
        process.stdout.write(html);
      }
    },
  );

program
  .command("ast")
  .description("Dump the AST for a .zm file as JSON")
  .argument("<file>", "ZagMark source file (.zm)")
  .action((file: string) => {
    const filePath = resolve(file);
    const source = readFileSync(filePath, "utf-8");
    const doc = parse(source);
    // Convert Map to plain object for JSON serialization
    const serializable = {
      ...doc,
      footnotes: Object.fromEntries(doc.footnotes),
    };
    console.log(JSON.stringify(serializable, null, 2));
  });

program.parse();
