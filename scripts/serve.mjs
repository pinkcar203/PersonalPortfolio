// Serves the static export under the same path GitHub Pages uses.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const base = "/PersonalPortfolio";
const root = join(import.meta.dirname, "../out");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".woff2": "font/woff2", ".ico": "image/x-icon", ".txt": "text/plain" };

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (!path.startsWith(`${base}/`)) return res.writeHead(404).end();
  const file = join(root, normalize(path.slice(base.length)), path.endsWith("/") ? "index.html" : "");
  try {
    if (!file.startsWith(root)) throw new Error("outside");
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" }).end(body);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(4173, () => console.log(`http://localhost:4173${base}/`));
