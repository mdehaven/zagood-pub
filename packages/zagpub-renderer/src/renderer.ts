import puppeteer, { type Browser, type PDFOptions as PuppeteerPDFOptions } from "puppeteer";
import { parse, compileHtml } from "@zagmark/core";
import { loadTheme, type ThemeName } from "@zagmark/themes";

// ─── Types ──────────────────────────────────────────────────

export interface RenderOptions {
  /** Built-in theme name (classic, modern, minimal) */
  themeName?: ThemeName;
  /** Raw theme CSS — overrides themeName if both provided */
  themeCss?: string;
  /** Additional custom CSS layered on top of theme */
  customCss?: string;
  /** Output format */
  format?: "pdf" | "png";
  /** Puppeteer PDF options passthrough */
  pdfOptions?: PDFOptions;
}

export interface PDFOptions {
  /** Print in landscape orientation */
  landscape?: boolean;
  /** Print background graphics (colors, images) */
  printBackground?: boolean;
  /** Scale of the content (0.1 – 2.0) */
  scale?: number;
}

export interface Renderer {
  /** Render ZagMark source to a PDF/PNG buffer */
  render(source: string, options?: RenderOptions): Promise<Buffer>;
  /** Render pre-compiled HTML to a PDF/PNG buffer */
  renderHtml(html: string, options?: RenderOptions): Promise<Buffer>;
  /** Close the browser instance */
  close(): Promise<void>;
}

// ─── Helpers ────────────────────────────────────────────────

function resolveThemeCss(options: RenderOptions = {}): string | undefined {
  if (options.themeCss) return options.themeCss;
  if (options.themeName) return loadTheme(options.themeName);
  return undefined;
}

function buildHtmlFromSource(source: string, options: RenderOptions = {}): string {
  const doc = parse(source);
  const themeCss = resolveThemeCss(options);

  let html = compileHtml(doc, { standalone: true, themeCss });

  // Inject custom CSS before closing </head>
  if (options.customCss) {
    html = html.replace(
      "</head>",
      `  <style>\n${options.customCss}\n</style>\n</head>`,
    );
  }

  return html;
}

function injectCustomCss(html: string, customCss?: string): string {
  if (!customCss) return html;
  return html.replace(
    "</head>",
    `  <style>\n${customCss}\n</style>\n</head>`,
  );
}

function toPuppeteerPdfOptions(opts?: PDFOptions): PuppeteerPDFOptions {
  return {
    // Let the CSS @page rules control the format
    preferCSSPageSize: true,
    printBackground: opts?.printBackground ?? true,
    landscape: opts?.landscape,
    scale: opts?.scale,
  };
}

// ─── One-shot rendering ─────────────────────────────────────

/**
 * Render ZagMark source to a PDF buffer.
 * Launches and closes a browser for each call.
 * For batch operations, use `createRenderer()` instead.
 */
export async function renderPdf(
  source: string,
  options: RenderOptions = {},
): Promise<Buffer> {
  const renderer = await createRenderer();
  try {
    return await renderer.render(source, { ...options, format: "pdf" });
  } finally {
    await renderer.close();
  }
}

/**
 * Render pre-compiled HTML to a PDF buffer.
 */
export async function renderPdfFromHtml(
  html: string,
  options: RenderOptions = {},
): Promise<Buffer> {
  const renderer = await createRenderer();
  try {
    return await renderer.renderHtml(html, { ...options, format: "pdf" });
  } finally {
    await renderer.close();
  }
}

/**
 * Render ZagMark source and write to a file.
 */
export async function renderToFile(
  source: string,
  outputPath: string,
  options: RenderOptions = {},
): Promise<void> {
  const { writeFile } = await import("node:fs/promises");
  const { resolve } = await import("node:path");
  const buffer = await renderPdf(source, options);
  await writeFile(resolve(outputPath), buffer);
}

// ─── Persistent renderer ────────────────────────────────────

/**
 * Create a renderer that keeps a browser instance alive for batch operations.
 * Call `renderer.close()` when done.
 */
export async function createRenderer(): Promise<Renderer> {
  const browser: Browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  async function renderHtmlImpl(html: string, options: RenderOptions = {}): Promise<Buffer> {
    const page = await browser.newPage();

    try {
      const finalHtml = injectCustomCss(html, options.customCss);
      await page.setContent(finalHtml, { waitUntil: "networkidle0" });

      if (options.format === "png") {
        const buffer = await page.screenshot({
          fullPage: true,
          type: "png",
        });
        return Buffer.from(buffer);
      }

      // Default: PDF
      const pdfBuffer = await page.pdf(toPuppeteerPdfOptions(options.pdfOptions));
      return Buffer.from(pdfBuffer);
    } finally {
      await page.close();
    }
  }

  return {
    async render(source: string, options: RenderOptions = {}): Promise<Buffer> {
      const html = buildHtmlFromSource(source, options);
      return renderHtmlImpl(html, options);
    },

    async renderHtml(html: string, options: RenderOptions = {}): Promise<Buffer> {
      return renderHtmlImpl(html, options);
    },

    async close(): Promise<void> {
      await browser.close();
    },
  };
}
