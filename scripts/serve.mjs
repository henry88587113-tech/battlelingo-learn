/**
 * Local static server for previewing dist/ exactly as GitHub Pages serves it.
 * Usage: node scripts/serve.mjs [port]   (default 4173)
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");
const PORT = Number(process.argv[2] || 4173);

const site = JSON.parse(await readFile(path.join(ROOT, "data/site.json"), "utf8"));
const base = site.basePath || "";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

createServer(async (req, res) => {
  try {
    let url = decodeURIComponent((req.url || "/").split("?")[0]);
    if (base && url.startsWith(base)) url = url.slice(base.length) || "/";
    if (url.endsWith("/")) url += "index.html";
    const file = path.join(DIST, path.normalize(url).replace(/^(\.\.[/\\])+/, ""));
    const info = await stat(file);
    if (!info.isFile()) throw new Error("not a file");
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    try {
      const body = await readFile(path.join(DIST, "404.html"));
      res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
      res.end(body);
    } catch {
      res.writeHead(404).end("Not found");
    }
  }
}).listen(PORT, () => {
  console.log(`Serving dist/ at http://localhost:${PORT}${base}/`);
});
