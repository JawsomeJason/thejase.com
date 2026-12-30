import { readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { brotliCompressSync } from "node:zlib";
import { firstAnswer } from "./weather/answers.mjs";

const TYPES = {
  html: "text/html; charset=utf-8", css: "text/css", js: "text/javascript", mjs: "text/javascript", json: "application/json", svg: "image/svg+xml",
  woff2: "font/woff2", woff: "font/woff", ttf: "font/ttf", otf: "font/otf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp",
  avif: "image/avif", gif: "image/gif", ico: "image/x-icon", mp4: "video/mp4", webm: "video/webm", pdf: "application/pdf",
};
const COMPRESSED = ["html", "css", "js", "mjs", "json", "svg"];

/** Serves a built site on a free port of this machine. */
export function serve(root) {
  const isFile = (f) => statSync(f, { throwIfNoEntry: false })?.isFile();
  const server = createServer((req, res) => {
    if (req.url === "/api/weather") return void res.writeHead(200, { "content-type": "application/json" }).end(firstAnswer());
    let file;
    try {
      const wanted = path.join(root, path.posix.normalize(decodeURIComponent(new URL(req.url, "http://localhost").pathname)));
      file = [wanted, path.join(wanted, "index.html"), `${wanted.replace(/\/$/, "")}.html`].find(isFile);
    } catch {}
    if (!file) return void res.writeHead(404).end("not found");
    const type = path.extname(file).slice(1).toLowerCase();
    const body = readFileSync(file);
    const squeeze = COMPRESSED.includes(type) && /\bbr\b/.test(req.headers["accept-encoding"] ?? "");
    res.writeHead(200, { "content-type": TYPES[type] ?? "application/octet-stream", ...(squeeze && { "content-encoding": "br" }) });
    res.end(squeeze ? brotliCompressSync(body) : body);
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject).listen(0, "127.0.0.1", () => resolve({ origin: `http://127.0.0.1:${server.address().port}`, close: () => server.close() }));
  });
}
