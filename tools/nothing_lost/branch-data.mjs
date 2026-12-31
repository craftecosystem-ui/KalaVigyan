// Passes every request on to the public service, except that Kutch Ajrakh's document is this
// branch's own. Without it the page is drawn from the live words, and nothing new is compared.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";

const [origin, port = "8000"] = process.argv.slice(2);
if (!origin) throw new Error("branch-data.mjs needs the address of the public service");
const OWN = "/api/crafts/Kutch-Ajrakh/monograph";
// The service gives a document's keys the shortest first, and some drawings are made in that order.
const byKey = ([a], [b]) => Buffer.byteLength(a) - Buffer.byteLength(b) || Buffer.compare(Buffer.from(a), Buffer.from(b));
const asServed = (_, held) => (held && typeof held === "object" && !Array.isArray(held) ? Object.fromEntries(Object.entries(held).sort(byKey)) : held);
const own = JSON.stringify(JSON.parse(await readFile(new URL("../../shared/monograph.document.golden.json", import.meta.url), "utf8")), asServed);
const DROPPED = new Set(["host", "connection", "accept-encoding", "content-length"]);
let given = 0;

createServer(async (asked, answer) => {
  const url = new URL(asked.url, "http://localhost");
  if (url.pathname === "/branch-data") return answer.end(String(given));
  if (asked.method === "GET" && url.pathname === OWN) {
    given += 1;
    answer.writeHead(200, { "content-type": "application/json" });
    return answer.end(own);
  }
  if (asked.method !== "GET" && asked.method !== "HEAD") return answer.writeHead(405).end();
  try {
    const headers = Object.fromEntries(Object.entries(asked.headers).filter(([name]) => !DROPPED.has(name)));
    const got = await fetch(origin.replace(/\/+$/, "") + asked.url, { method: asked.method, headers });
    answer.writeHead(got.status, { "content-type": got.headers.get("content-type") ?? "application/octet-stream" });
    answer.end(Buffer.from(await got.arrayBuffer()));
  } catch (error) {
    answer.writeHead(502).end(String(error));
  }
}).listen(Number(port), "127.0.0.1");
