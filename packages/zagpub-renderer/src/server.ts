import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFileSync, watchFile, unwatchFile } from "node:fs";
import { resolve } from "node:path";
import { parse, compileHtml } from "@zagmark/core";
import { loadTheme, type ThemeName } from "@zagmark/themes";

// ─── Types ──────────────────────────────────────────────────

export interface ServeOptions {
  /** Port to serve on (default: 3333) */
  port?: number;
  /** Built-in theme name */
  themeName?: ThemeName;
  /** Raw theme CSS */
  themeCss?: string;
  /** Custom CSS to inject */
  customCss?: string;
  /** Enable file watching for live reload */
  watch?: boolean;
}

// ─── Live reload script ─────────────────────────────────────

const LIVE_RELOAD_SCRIPT = `
<script>
(function() {
  let es;
  function connect() {
    es = new EventSource('/__reload');
    es.onmessage = function() { location.reload(); };
    es.onerror = function() {
      es.close();
      setTimeout(connect, 1000);
    };
  }
  connect();
})();
</script>
`;

// ─── Server ─────────────────────────────────────────────────

/**
 * Start a live preview server for a ZagMark file.
 * Serves the compiled HTML and optionally watches for file changes.
 */
export function serve(filePath: string, options: ServeOptions = {}) {
  const { port = 3333, watch = true } = options;
  const absPath = resolve(filePath);

  // SSE clients for live reload
  const clients: Set<ServerResponse> = new Set();

  function compileFile(): string {
    const source = readFileSync(absPath, "utf-8");
    const doc = parse(source);
    const themeCss = options.themeCss ?? (options.themeName ? loadTheme(options.themeName) : undefined);

    let html = compileHtml(doc, { standalone: true, themeCss });

    if (options.customCss) {
      html = html.replace(
        "</head>",
        `  <style>\n${options.customCss}\n</style>\n</head>`,
      );
    }

    if (watch) {
      html = html.replace("</body>", `${LIVE_RELOAD_SCRIPT}\n</body>`);
    }

    return html;
  }

  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    if (req.url === "/__reload") {
      // SSE endpoint for live reload
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      });
      clients.add(res);
      req.on("close", () => clients.delete(res));
      return;
    }

    // Serve compiled HTML
    try {
      const html = compileFile();
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(html);
    } catch (err) {
      res.writeHead(500, { "Content-Type": "text/plain" });
      res.end(`Error compiling ${filePath}: ${err}`);
    }
  });

  // File watcher
  if (watch) {
    watchFile(absPath, { interval: 300 }, () => {
      for (const client of clients) {
        client.write("data: reload\n\n");
      }
    });
  }

  server.listen(port, () => {
    console.log(`ZagPub preview server running at http://localhost:${port}`);
    console.log(`Serving: ${absPath}`);
    if (watch) console.log("Watching for changes...");
  });

  // Cleanup
  const stop = () => {
    if (watch) unwatchFile(absPath);
    for (const client of clients) client.end();
    clients.clear();
    server.close();
  };

  return { server, stop };
}
