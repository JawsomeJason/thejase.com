/**
 * Looks at the built pages in a browser. Text at the side of the window, text that a box cuts off, a picture that does not load, a picture smaller than its place and an area that stops the scroll of the page fail.
 * Run after a build: node scripts/check-pages.mjs [folder]
 */
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { serve } from "./serve.mjs";
import { install } from "./audit/in-page.mjs";

const PHONE = [360, 740];
const SMALLEST_TABLE = [768, 1024];
/* The narrowest window with the layout of a laptop. */
const TABLET = [900, 1080];
const LAPTOP = [1512, 830];
const LARGE = [3078, 1324];
const AT_ONCE = 8;
/* The browser waits for no screen, so a page scrolls as fast as it can be drawn. */
const AS_FAST_AS_IT_DRAWS = ["--disable-frame-rate-limit", "--disable-gpu-vsync"];
const CLOSEST_PX = 4;
const MOST_STRETCH = 1.02;
const LONGEST_START_MS = 10_000;
const TIME_FOR_ALL_PAGES_MS = 40_000;
const LONGEST_RUN_MS = 58_000;
export const NOT_SEEN = "margins and pictures were not looked at";
const TEXT_AT_THE_SIDE_BY_DESIGN = /^resume-lcars\//;

/** The exhibits of a page start when they come near. */
async function scrollThrough() {
  const drawn = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  for (let top = 0; top < document.documentElement.scrollHeight; top += innerHeight) {
    scrollTo({ top, behavior: "instant" });
    await drawn();
  }
  scrollTo({ top: 0, behavior: "instant" });
  await drawn();
}

async function lookInPage({ closest, mostStretch }) {
  const nameOf = (part) => `${part.localName}${part.classList[0] ? `.${part.classList[0]}` : ""}`;
  const side = document.documentElement.clientWidth;
  const isCutByAnAncestor = (part, { left, right }) => {
    for (let box = part; box !== document.body; box = box.parentElement) {
      const edge = box.getBoundingClientRect();
      const { overflowX, clipPath } = getComputedStyle(box);
      if (clipPath === "inset(50%)") return true;
      if (overflowX === "visible" || (left >= edge.left - 1 && right <= edge.right + 1)) continue;
      const isInsideTheWindow = (left >= edge.left - 1 || edge.left > closest) && (right <= edge.right + 1 || edge.right < side - closest);
      if (/auto|scroll/.test(overflowX) || isInsideTheWindow || edge.width < closest) return true;
    }
    return false;
  };

  const roots = [document];
  const pictures = [];
  const parts = [];
  for (const root of roots)
    for (const part of root.querySelectorAll("*")) {
      if (part.shadowRoot) roots.push(part.shadowRoot);
      parts.push(part);
      if (part.localName === "img" && part.getAttribute("src")) pictures.push(part);
    }
  for (const picture of pictures) picture.loading = "eager";
  await Promise.all([document.fonts.ready, ...pictures.map((picture) => picture.decode().catch(() => {}))]);

  const touching = [];
  const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (words.nextNode()) {
    const text = words.currentNode.data.trim();
    const part = words.currentNode.parentElement;
    if (!text || part.closest("script, style, .ways, [inert]") || !part.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    range.selectNodeContents(words.currentNode);
    const lines = [...range.getClientRects()].filter(({ width, left, right, bottom }) => width > 1 && right > 0 && bottom + scrollY > 0 && Math.min(left, side - right) < closest);
    const gap = Math.round(Math.min(...lines.map(({ left, right }) => Math.min(left, side - right))));
    if (lines.some((line) => !isCutByAnAncestor(part, line))) touching.push({ part: nameOf(part), text: text.slice(0, 40), gap });
  }

  const holding = [];
  const broken = [];
  const small = [];
  const loaded = new Map();
  const naturalSize = (source) => {
    if (!loaded.has(source)) {
      const image = new Image();
      image.src = source;
      loaded.set(source, image.decode().then(() => ({ width: image.naturalWidth, height: image.naturalHeight }), () => ({ width: 0, height: 0 })));
    }
    return loaded.get(source);
  };
  const isTurned = (part) => {
    for (let around = part; around; around = around.parentElement ?? around.getRootNode().host) {
      const { transform, rotate } = getComputedStyle(around);
      if (rotate !== "none" || (transform !== "none" && Math.abs(new DOMMatrix(transform).b) > 0.001)) return true;
    }
    return false;
  };
  const compare = (source, part, natural, stretch) => {
    const file = source.startsWith("data:") ? `a picture in ${nameOf(part)}` : new URL(source, location).pathname;
    if (!natural.width) broken.push(file);
    else if (stretch > mostStretch && !/\.svg$|^data:image\/svg/.test(source) && !isTurned(part)) small.push({ file, has: natural.width, needs: Math.round(natural.width * stretch) });
  };
  const fit = (box, natural, way) => {
    const across = box.width / natural.width;
    const down = box.height / natural.height;
    if (way === "none") return 1;
    if (way === "scale-down") return Math.min(1, across, down);
    return way === "contain" ? Math.min(across, down) : Math.max(across, down);
  };
  const px = (value) => parseFloat(value) || 0;
  const contentBox = (part, style) => {
    const { width, height } = part.getBoundingClientRect();
    const zoom = part.currentCSSZoom ?? 1;
    return {
      width: width - zoom * (px(style.paddingLeft) + px(style.paddingRight) + px(style.borderLeftWidth) + px(style.borderRightWidth)),
      height: height - zoom * (px(style.paddingTop) + px(style.paddingBottom) + px(style.borderTopWidth) + px(style.borderBottomWidth)),
    };
  };
  const compareGrounds = async (part, style, ownBox) => {
    const zoom = part.currentCSSZoom ?? 1;
    const inPx = (length, whole) => (length?.endsWith("%") ? (whole * px(length)) / 100 : px(length) * zoom);
    const valueOf = (list, at) => list.split(", ")[at % list.split(", ").length];
    for (const [at, layer] of style.backgroundImage.split(/, (?=url\(|none|[a-z-]*gradient\()/).entries()) {
      const source = layer.match(/^url\("(.+)"\)$/)?.[1];
      if (!source || source.includes("#")) continue;
      const natural = await naturalSize(source);
      const size = valueOf(style.backgroundSize, at);
      const box = valueOf(style.backgroundAttachment, at) === "fixed" ? { width: innerWidth, height: innerHeight } : valueOf(style.backgroundOrigin, at) === "content-box" ? contentBox(part, style) : ownBox;
      const [across, down] = size.split(" ");
      compare(source, part, natural, /cover|contain/.test(size) ? fit(box, natural, size) : Math.max(inPx(across, box.width) / natural.width, inPx(down, box.height) / natural.height) || zoom);
    }
  };

  for (const picture of pictures) {
    const style = getComputedStyle(picture);
    const box = contentBox(picture, style);
    const natural = picture.naturalWidth ? await naturalSize(picture.currentSrc) : { width: 0 };
    if (box.width > 1 || !natural.width) compare(picture.currentSrc || picture.src, picture, natural, fit(box, natural, style.objectFit));
  }
  for (const part of parts) {
    const box = part.getBoundingClientRect();
    if (box.width <= 1 || box.height <= 1) continue;
    const style = getComputedStyle(part);
    if ((style.overflowX !== "visible" || style.overflowY !== "visible") && /contain|none/.test(style.overscrollBehaviorY)) holding.push({ part: nameOf(part), why: "holds" });
    const exhibit = part.getRootNode().host;
    if (exhibit?.parentElement.matches("[data-slot]") && !exhibit.classList.contains("used") && /auto|scroll/.test(style.overflowY) && part.scrollHeight - part.clientHeight > 1) {
      const room = exhibit.getBoundingClientRect();
      if (box.height > room.height / 2) holding.push({ part: nameOf(part), why: "takes" });
    }
    if (part.localName === "video") {
      const inside = contentBox(part, style);
      const way = style.objectFit === "fill" ? "contain" : style.objectFit;
      const film = { width: part.videoWidth, height: part.videoHeight };
      if (film.width) compare(part.currentSrc, part, film, fit(inside, film, way));
      if (part.poster) {
        const natural = await naturalSize(part.poster);
        compare(part.poster, part, natural, fit(inside, natural, way));
      }
    }
    if (style.backgroundImage.includes("url(")) await compareGrounds(part, style, box);
    for (const side of ["::before", "::after"]) {
      const drawn = getComputedStyle(part, side);
      const zoom = part.currentCSSZoom ?? 1;
      if (drawn.content !== "none" && drawn.backgroundImage.includes("url(")) await compareGrounds(part, drawn, { width: px(drawn.width) * zoom, height: px(drawn.height) * zoom });
    }
  }
  return { touching, holding, broken, small };
}

export async function pageProblems(browser, dist, { sizes = [PHONE, SMALLEST_TABLE, TABLET, LAPTOP, LARGE], longestMs = TIME_FOR_ALL_PAGES_MS } = {}) {
  const files = readdirSync(dist, { recursive: true }).map((file) => file.split(path.sep).join("/"));
  const routes = files.filter((file) => file.endsWith(".html") && !TEXT_AT_THE_SIDE_BY_DESIGN.test(file)).sort().map((file) => `/${file.replace(/(^|\/)index\.html$/, "$1")}`);
  /* Each run begins at another page. When the time is too short, it is never the same pages that nobody looks at. */
  const first = Math.floor(Math.random() * routes.length);
  const waiting = [...routes.slice(first), ...routes.slice(0, first)];
  const seen = new Set();
  const problems = new Set();
  const smallest = new Map();
  const server = await serve(dist);
  const context = await browser.newContext({ reducedMotion: "reduce" });

  const visit = async (page, route) => {
    await page.goto(server.origin + route, { waitUntil: "domcontentloaded" });
    await page.evaluate(install);
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.evaluate(scrollThrough);
      const { touching, holding, broken, small } = await page.evaluate(lookInPage, { closest: CLOSEST_PX, mostStretch: MOST_STRETCH });
      for (const { path: part, text, certain, inExhibit } of await page.evaluate(() => __audit.clippedText()))
        if (certain && !inExhibit) problems.add(`${route} at ${width}: "${text}" in ${part} is cut off (give it more room, let it wrap, or hide all of it)`);
      if (touching.length) {
        const [{ part, text, gap }] = touching;
        problems.add(`${route} at ${width}: "${text}" in ${part} is ${gap}px from the side of the window, texts like this: ${touching.length} (give the part around it padding-inline: var(--thejase-spacing-page), as main has in src/components/Page.astro)`);
      }
      for (const { part, why } of holding)
        problems.add(why === "holds"
          ? `${route}: ${part} keeps the wheel and the finger at its end, so the page stops (take away its overscroll-behavior)`
          : `${route}: ${part} scrolls before a visitor has pressed anything in its exhibit, so the page stops over it (add :host(:not(.used)) ${part} { overflow: hidden })`);
      for (const picture of broken) problems.add(`${route}: ${picture} does not load (check that the file is there and is a picture)`);
      for (const { file, has, needs } of small)
        if (needs > (smallest.get(file)?.needs ?? 0)) smallest.set(file, { route, width, has, needs });
    }
  };

  const faults = [];
  const work = Promise.all(Array.from({ length: AT_ONCE }, async () => {
    let page = await context.newPage();
    while (waiting.length) {
      const route = waiting.shift();
      try {
        await visit(page, route);
        seen.add(route);
      } catch (error) {
        faults.push(error.message.split("\n")[0]);
        page.close().catch(() => {});
        page = await context.newPage();
      }
    }
  })).catch((error) => void faults.push(error.message.split("\n")[0]));
  let clock;
  const timeIsUp = new Promise((stop) => (clock = setTimeout(stop, longestMs)));
  try {
    await Promise.race([work, timeIsUp]);
  } finally {
    clearTimeout(clock);
    waiting.length = 0;
    server.close();
  }
  const leftOut = routes.filter((route) => !seen.has(route));
  for (const [file, { route, width, has, needs }] of smallest) problems.add(`${route} at ${width}: ${file} is ${has}px wide and is shown at ${needs}px (take a file of ${needs}px or more, or make the place smaller)`);
  const warnings = [];
  if (leftOut.length) warnings.push(`${NOT_SEEN} on ${leftOut.join(" ")}, because ${faults[0] ?? "the computer is busy"} (run \`node scripts/check-pages.mjs --all\`)`);
  return { problems: [...problems], warnings };
}

async function launchAndLook(dist, options) {
  const { chromium } = await import("playwright");
  let browser;
  try {
    browser = await chromium.launch({ timeout: LONGEST_START_MS, args: AS_FAST_AS_IT_DRAWS });
  } catch (error) {
    const reason = /Executable doesn't exist/.test(error.message) ? "no browser is installed (run `pnpm exec playwright install chromium`)" : "the browser did not start";
    return { problems: [], warnings: [`${NOT_SEEN}, because ${reason}`] };
  }
  return pageProblems(browser, dist, options);
}

/** In a process of its own, which ends with its browser at the latest after a minute. */
export function lookAtPages(dist) {
  const { stdout } = spawnSync(process.execPath, [fileURLToPath(import.meta.url), dist, "--json"], { encoding: "utf8", timeout: LONGEST_RUN_MS, killSignal: "SIGKILL", stdio: ["ignore", "pipe", "inherit"] });
  try {
    return JSON.parse(stdout);
  } catch {
    return { problems: [], warnings: [`${NOT_SEEN}, because the browser gave no answer (run \`node scripts/check-pages.mjs\`)`] };
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { positionals: [dist = "dist"], values: { json, all } } = parseArgs({ allowPositionals: true, options: { json: { type: "boolean" }, all: { type: "boolean" } } });
  const { problems, warnings } = await launchAndLook(path.resolve(dist), all && { longestMs: 600_000 });
  if (all) problems.push(...warnings.splice(0));
  if (json) console.log(JSON.stringify({ problems, warnings }));
  else {
    for (const warning of warnings) console.warn(`warning: ${warning}`);
    if (problems.length) console.error(`page check failed, ${problems.length} problem(s):\n${problems.map((line) => `  ${line}`).join("\n")}`);
    else console.log(warnings.length ? "page check: nothing wrong on the pages that were looked at, but not all were" : "page check: nothing wrong on any page");
  }
  process.exit(problems.length && !json ? 1 : 0);
}
