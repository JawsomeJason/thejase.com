import { readdirSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { serve } from "./serve.mjs";

export const PHONE = { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true };
const KINDS = { Document: "html", Stylesheet: "css", Script: "js", Font: "fonts", Image: "images" };
const AT_ONCE = 8, QUIET_MS = 500, LONGEST_WAIT_MS = 6000;

/** Counts what a page transfers, as the network of the browser says it. The audit and `pnpm check` share it, so both mean the same bytes. */
export async function countRequests(cdp) {
  const requests = new Map();
  let open = 0, last = Date.now();
  cdp.on("Network.requestWillBeSent", ({ requestId, type, request }) => {
    if (!requests.has(requestId)) open++;
    requests.set(requestId, { url: request.url, kind: KINDS[type] ?? "other", bytes: 0 });
    last = Date.now();
  });
  const end = ({ requestId, encodedDataLength = 0 }) => {
    if (!requests.has(requestId)) return;
    requests.get(requestId).bytes = encodedDataLength;
    open--;
    last = Date.now();
  };
  cdp.on("Network.loadingFinished", end);
  cdp.on("Network.loadingFailed", end);
  await cdp.send("Network.enable");
  return {
    requests,
    isQuiet: () => open <= 0 && Date.now() - last >= QUIET_MS,
    bytes() {
      const bytes = { html: 0, css: 0, js: 0, fonts: 0, images: 0, other: 0 };
      for (const request of requests.values()) bytes[request.kind] += request.bytes;
      return bytes;
    },
  };
}

/** What a phone loads of each built page before somebody scrolls: the files, and the KB of each kind. A page that did not load is not in it. */
export async function loadsOfPages(dist) {
  const site = await serve(dist), loads = {};
  const queue = readdirSync(dist, { recursive: true }).map((file) => file.split(path.sep).join("/")).filter((file) => file.endsWith(".html"));
  let browser;
  try {
    browser = await chromium.launch();
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
      for (let file; (file = queue.shift()); ) {
        const context = await browser.newContext(PHONE);
        try {
          const page = await context.newPage(), counted = await countRequests(await context.newCDPSession(page));
          await page.goto(new URL(file.replace(/(^|\/)index\.html$/, "$1"), `${site.origin}/`).href, { waitUntil: "load" });
          for (const until = Date.now() + LONGEST_WAIT_MS; !counted.isQuiet() && Date.now() < until; ) await page.waitForTimeout(50);
          loads[file] = {
            files: new Set([...counted.requests.values()].filter(({ url, bytes }) => bytes && url.startsWith(site.origin)).map(({ url }) => decodeURIComponent(new URL(url).pathname).slice(1))),
            kib: Object.fromEntries(Object.entries(counted.bytes()).map(([kind, bytes]) => [kind, Math.round(bytes / 102.4) / 10])),
          };
        } catch {
        } finally {
          await context.close();
        }
      }
    }));
  } finally {
    await browser?.close();
    site.close();
  }
  return loads;
}
