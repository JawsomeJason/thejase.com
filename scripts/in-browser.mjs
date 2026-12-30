import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { after, before, test } from "node:test";
import playwright from "playwright";
import { firstAnswer } from "./weather/answers.mjs";

export const DIST = path.join(import.meta.dirname, "../dist");
export const { brands } = JSON.parse(readFileSync(path.join(import.meta.dirname, "../src/content/deck.json"), "utf8"));
export const PAGES = ["/", ...brands.map((company) => `/${company}/`), "/contact/"];
export const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".mp4": "video/mp4" };
export const LONGEST_STORY = 60_000;
export const BUSY = 5;

export function answer({ url, headers }, response) {
  if (url === "/api/weather") return response.writeHead(200, { "content-type": "application/json" }).end(firstAnswer());
  let file = path.join(DIST, decodeURIComponent(new URL(url, "http://site").pathname));
  if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, "index.html");
  if (!existsSync(file)) return response.writeHead(404).end();
  const type = { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" };
  const whole = readFileSync(file);
  const part = /^bytes=(\d+)-(\d*)$/.exec(headers.range ?? "");   // Safari plays a film only from a server that can send a part of it
  if (!part) return response.writeHead(200, type).end(whole);
  const [first, last] = [Number(part[1]), part[2] ? Math.min(Number(part[2]), whole.length - 1) : whole.length - 1];
  response.writeHead(206, { ...type, "content-range": `bytes ${first}-${last}/${whole.length}` }).end(whole.subarray(first, last + 1));
}

export let server, home;
before(async () => {
  server = createServer(answer);
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  home = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

/** Closes the way to other sites: the weather card would ask the real service. */
export const stayHome = (context) => context.route((url) => url.protocol.startsWith("http") && !["127.0.0.1", "localhost"].includes(url.hostname), (route) => route.abort());

/** Runs `visitOne` for each address, a few at a time, in one browser that closes whatever happens. */
export async function inBrowser(engine, addresses, visitOne) {
  const browser = await playwright[engine].launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1512, height: 830 } });
    await stayHome(context);
    const waiting = [...addresses];
    const found = [];
    await Promise.all(Array.from({ length: BUSY }, async () => {
      while (waiting.length) {
        const address = waiting.shift();
        const page = await context.newPage();
        found.push(await visitOne(page, address));
        await page.close();
      }
    }));
    return found;
  } finally {
    await browser.close();
  }
}

/** Opens the page, lets its first window play its whole story, and says what went wrong. */
export async function visit(page, address) {
  const wrong = [];
  page.on("pageerror", ({ message }) => wrong.push(message));
  page.on("console", (message) => message.type() === "error" && !/ViewTransition|Prefetch request denied: URL must be secure/.test(message.text()) && wrong.push(message.text()));
  await page.goto(home + address);
  await page.evaluate(() => {
    window.widest = 0;
    const measure = () => {
      window.widest = Math.max(window.widest, document.documentElement.scrollWidth - innerWidth);
      requestAnimationFrame(measure);
    };
    measure();
  });
  await page.waitForTimeout(500);
  const plays = await page.evaluate(() => Boolean(document.querySelector(".part.first .play")));
  if (plays) await page.waitForFunction(() => document.querySelector(".part.first .play").dataset.state === "ended", undefined, { timeout: LONGEST_STORY }).catch(() => wrong.push("the first window did not finish its story"));
  const moved = await page.evaluate(() => scrollY);
  if (moved) wrong.push(`the page scrolled itself to ${moved}`);
  const widest = await page.evaluate(() => window.widest);
  if (widest > 0) wrong.push(`the page was ${widest}px wider than its window`);
  return wrong.map((what) => `${address}: ${what}`);
}

export const focused = (page) => page.evaluate(() => {
  let element = document.activeElement;
  while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
  return element.id || (element.getAttribute("aria-label") ?? element.textContent).trim();
});
export const tabKey = (engine) => (engine === "webkit" ? "Alt+Tab" : "Tab");
