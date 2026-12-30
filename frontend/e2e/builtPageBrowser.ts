import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { Page } from "@playwright/test";

import { builtPageWide } from "@/lib/server/builtPageWide";

import { FONT_PATH, googleStylesheet, pageFontsLoaded, repoFont } from "./repoFonts";

const PUBLIC = join(process.cwd(), "public");
const TYPES: Record<string, string> = { js: "text/javascript", css: "text/css", svg: "image/svg+xml", json: "application/json" };

export async function openedBuiltPage(page: Page, name: string, width: number, changed: (html: string) => string = (html) => html): Promise<void> {
  const html = changed(builtPageWide(name, readFileSync(join(PUBLIC, "monographs", name, "index.html"), "utf8")));
  await page.unrouteAll({ behavior: "ignoreErrors" });
  await page.route("**/*", async (route) => {
    const { pathname, hostname } = new URL(route.request().url());
    if (hostname === "fonts.googleapis.com" && pathname === "/css2") return route.fulfill({ contentType: "text/css", body: googleStylesheet(route.request().url()) });
    if (hostname !== "page.test") return route.abort();
    if (pathname.startsWith(FONT_PATH)) return route.fulfill({ contentType: "font/woff2", headers: { "access-control-allow-origin": "*" }, body: repoFont(pathname) });
    if (pathname === "/") return route.fulfill({ contentType: "text/html; charset=utf-8", body: html });
    try {
      const suffix = pathname.split(".").pop() ?? "";
      return await route.fulfill({ contentType: TYPES[suffix] ?? "application/octet-stream", body: readFileSync(join(PUBLIC, pathname)) });
    } catch {
      return route.fulfill({ status: 404, body: "" });
    }
  });
  await page.setViewportSize({ width, height: 900 });
  await page.goto("http://page.test/", { waitUntil: "domcontentloaded" });
  await pageFontsLoaded(page);
}
