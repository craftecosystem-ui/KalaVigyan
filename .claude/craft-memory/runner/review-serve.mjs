import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { basename, extname, resolve, sep } from "node:path";
import { gzipSync } from "node:zlib";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".vtt": "text/vtt; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".pdf": "application/pdf",
  ".glb": "model/gltf-binary"
};
const COMPRESSED = new Set([".html", ".css", ".js", ".mjs", ".json", ".svg", ".txt", ".vtt", ".xml"]);
const SITE_API = "/api/";
const INDEX = "index.html";
const FIGURES = "monographs/kit/figures.css";

function refuse(response, status) {
  response.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  response.end(String(status));
}

async function servedFile(root, pathname) {
  const path = resolve(root, `.${decodeURIComponent(pathname)}`);
  if (path !== root && !path.startsWith(root + sep)) return null;
  const info = await stat(path).catch(() => null);
  if (info === null) return null;
  if (!info.isDirectory()) return path;
  const index = resolve(path, INDEX);
  return (await stat(index).catch(() => null))?.isFile() ? index : null;
}

async function withFigures(root, page) {
  const styles = await readFile(resolve(root, FIGURES), "utf8").catch(() => null);
  if (styles === null) return page;
  return Buffer.from(page.toString("utf8").replace("</head>", () => `<style>\n${styles}</style>\n</head>`).replace("<body>", '<body class="kv-wide">'));
}

async function sendFile(request, response, path, root) {
  const suffix = extname(path).toLowerCase();
  const headers = { "Content-Type": TYPES[suffix] ?? "application/octet-stream", "Cache-Control": "no-store" };
  let body = await readFile(path);
  if (basename(path) === INDEX) body = await withFigures(root, body);
  if (COMPRESSED.has(suffix) && /\bgzip\b/.test(request.headers["accept-encoding"] ?? "")) {
    body = gzipSync(body);
    headers["Content-Encoding"] = "gzip";
  }
  response.writeHead(200, { ...headers, "Content-Length": body.length });
  response.end(request.method === "HEAD" ? undefined : body);
}

async function fromSite(request, response, site) {
  const answer = await fetch(`${site}${request.url}`, { headers: { accept: request.headers.accept ?? "*/*" } });
  const body = Buffer.from(await answer.arrayBuffer());
  response.writeHead(answer.status, { "Content-Type": answer.headers.get("content-type") ?? "application/octet-stream", "Content-Length": body.length });
  response.end(body);
}

async function answer(root, site, request, response) {
  if (request.method !== "GET" && request.method !== "HEAD") return refuse(response, 405);
  const { pathname } = new URL(request.url ?? "/", "http://review.invalid");
  if (pathname.startsWith(SITE_API)) return fromSite(request, response, site);
  const path = await servedFile(root, pathname).catch(() => null);
  return path === null ? refuse(response, 404) : sendFile(request, response, path, root);
}

export async function serveStatic(root, site) {
  const server = createServer((request, response) => {
    answer(root, site, request, response).catch((error) => {
      if (!response.headersSent) response.writeHead(502, { "Content-Type": "text/plain; charset=utf-8" });
      response.end(String(error));
    });
  });
  await new Promise((listening) => server.listen(0, "127.0.0.1", listening));
  const { port } = server.address();
  const close = () =>
    new Promise((closed) => {
      server.closeAllConnections();
      server.close(closed);
    });
  return { origin: `http://127.0.0.1:${port}`, close };
}
