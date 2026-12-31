import axe from "axe-core";
import sharp from "sharp";
import { overLine, pathOf, readWeights } from "../page-weights.mjs";
import { install } from "./in-page.mjs";
import { keepFromOtherApps } from "./other-apps.mjs";

export const WIDTHS = [320, 390, 768, 1280, 1920];
export const RUNS = 5;
export const GOALS = { lcpMs: 1500, lcpMsOfPage: { "/": 2000 }, cls: 0 };
// https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md
// Lighthouse's Slow 4G as applied per request: 150 ms RTT x 3.75, and 90% of 1.6 Mbps down and 750 Kbps up.
const NETWORK = { latency: 562.5, downloadThroughput: (1474.56 * 1024) / 8, uploadThroughput: (675 * 1024) / 8 };
const CPU_SLOWDOWN = 9;
const MAX_SCREENS = 60;
const MAX_STOPS = 500;
const PHONE = { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true };
const mbps = (bytesPerSecond) => ((bytesPerSecond * 8) / 1024 / 1024).toFixed(2);
export const THROTTLE =
  `Phone profile: ${PHONE.viewport.width}x${PHONE.viewport.height} at ${PHONE.deviceScaleFactor}x, empty cache, ` +
  `Slow 4G applied by the browser to every request (${NETWORK.latency} ms latency, ${mbps(NETWORK.downloadThroughput)} Mbps down, ${mbps(NETWORK.uploadThroughput)} Mbps up), CPU slowed ${CPU_SLOWDOWN}x. ` +
  `Median of ${RUNS} runs. The CPU factor turns a fast Mac into a mid-range phone; a slower computer needs a smaller one.`;

const MOST_LOOKS = 4;
const DESKTOP = { width: 1280, height: 900 };
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const median = (list) => list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)];

async function withPage({ browser, url }, options, run) {
  const context = await browser.newContext({ viewport: DESKTOP, reducedMotion: "reduce", colorScheme: "light", ...options });
  try {
    await context.addInitScript(keepFromOtherApps);
    const page = await context.newPage();
    await page.addInitScript(install);
    if (options.before) await options.before(page);
    const response = await page.goto(url, { waitUntil: "load" });
    if (response && !response.ok()) throw new Error(`${url} answered ${response.status()}`);
    await page.evaluate(install);
    if (options.settle !== false) {
      if (options.javaScriptEnabled !== false) await page.evaluate(() => document.fonts.ready.then(() => {}));
      await page.waitForTimeout(400);
    }
    if (options.ready) await options.ready(page);
    return await run(page);
  } finally {
    await context.close();
  }
}

async function scrollThrough(page, visit, pause = 150) {
  for (let step = 0; ; step++) {
    if (step === MAX_SCREENS) throw new Error(`the page is still going after ${MAX_SCREENS} screens`);
    await page.evaluate((n) => scrollTo({ top: n * innerHeight * 0.7, behavior: "instant" }), step);
    await page.waitForTimeout(pause);
    await visit();
    if (await page.evaluate(() => scrollY + innerHeight >= document.scrollingElement.scrollHeight - 1)) break;
  }
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
}

async function readPage(page) {
  const blocks = new Map();
  await scrollThrough(page, async () => {
    for (const b of await page.evaluate(() => __audit.readBlocks())) blocks.set(b.key, b);
  });
  return blocks;
}

const pixels = async (png) => {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, ...info };
};
const luminance = (r, g, b) => {
  const [x, y, z] = [r, g, b].map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
};
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

async function contrastFromPixels(page, selector) {
  const find = () => page.evaluate((s) => __audit.findText(s), selector);
  let text = await find(), shown, behind, still = false;
  for (let tries = 0; tries < 3 && !still; tries++) {
    if (!text?.rects.length) return { verdict: "unseen" };
    shown = await pixels(await page.screenshot({ animations: "disabled" }));
    await page.evaluate((s) => __audit.hideText(s), selector);
    try {
      behind = await pixels(await page.screenshot({ animations: "disabled" }));
    } finally {
      await page.evaluate((s) => __audit.restoreText(s), selector);
    }
    const now = await find();
    still = JSON.stringify(now?.rects) === JSON.stringify(text.rects);
    text = now;
  }
  if (!still) return { verdict: "review", why: "the text keeps moving" };
  if (!text.solid) return { verdict: "review", why: "see-through or pattern-filled text" };
  const ink = luminance(...text.rgb);
  let low = Infinity, high = 0, bad = 0, all = 0;
  for (const r of text.rects)
    for (let y = Math.floor(r.y); y < Math.floor(r.y + r.height); y++)
      for (let x = Math.floor(r.x); x < Math.floor(r.x + r.width); x++) {
        const i = (y * shown.width + x) * shown.channels;
        const under = behind.data.subarray(i, i + 3);
        if (under.equals(shown.data.subarray(i, i + 3))) continue;
        const c = ratio(ink, luminance(...under));
        low = Math.min(low, c);
        high = Math.max(high, c);
        if (c < text.need) bad++;
        all++;
      }
  if (!all) return { verdict: "review", why: "the text does not show: covered, or the same colour as what is behind it" };
  if (!bad) return { verdict: "pass", low };
  const detail = `${low.toFixed(2)} to ${high.toFixed(2)}:1, needs ${text.need}:1, ${Math.ceil((bad / all) * 100)}% of the text too low`;
  return { verdict: bad === all && !text.shadow ? "fail" : "review", why: "too low against what is behind it", detail };
}

async function runAxe(page) {
  for (const frame of page.frames()) await frame.evaluate(axe.source).catch(() => {});
  return page.evaluate(() => axe.run(document, { rules: { "target-size": { enabled: true } } }));
}

const targetsOf = (rule) => rule.nodes.map((n) => n.target.flat().join(" "));

async function axeAndContrast(page, where, { add, measures }) {
  const result = await runAxe(page);
  for (const rule of result.violations)
    if (!["color-contrast", "target-size"].includes(rule.id)) add("axe", "fail", `${rule.id}: ${rule.help}`, { targets: targetsOf(rule), where });
  for (const rule of result.incomplete)
    if (!["color-contrast", "target-size"].includes(rule.id)) add("axe", "review", `${rule.id}: ${rule.help}`, { targets: targetsOf(rule), where });

  // In forced colors the browser paints text in the reader's own palette unless the page opts out, and axe cannot see that.
  const recoloured = async (n) => where.startsWith("forced") && n.target.length === 1 && page.evaluate((s) => __audit.forced(s), String(n.target[0]));
  const contrast = async (list) => {
    const nodes = list.find((r) => r.id === "color-contrast")?.nodes ?? [];
    const kept = [];
    for (const n of nodes) if (!(await recoloured(n))) kept.push(n);
    return kept;
  };
  const lows = (await contrast(result.passes)).map((n) => n.any[0]?.data?.contrastRatio).filter(Boolean);
  const tooLow = await contrast(result.violations);
  measures.axe[where] = result.violations.filter(({ id }) => id !== "color-contrast" || tooLow.length).length;
  for (const n of tooLow) {
    const d = n.any[0].data;
    add("contrast", "fail", `${d.contrastRatio}:1, needs ${d.expectedContrastRatio}: ${d.fgColor} on ${d.bgColor}`, { targets: [n.target.flat().join(" ")], where });
  }
  for (const n of await contrast(result.incomplete)) {
    const targets = [n.target.flat().join(" ")];
    const judged = n.target.length === 1 && typeof n.target[0] === "string" ? await contrastFromPixels(page, n.target[0]) : { verdict: "review", why: "inside a frame or shadow root" };
    if (judged.verdict === "pass") lows.push(judged.low);
    else if (judged.verdict !== "unseen") add("contrast", judged.verdict, `text over an image, gradient or overlap: ${judged.why}`, { targets: judged.detail ? [`${targets[0]} (${judged.detail})`] : targets, where });
  }
  measures.contrast[where] = { textsMeasured: lows.length, lowest: lows.length ? Math.round(Math.min(...lows) * 100) / 100 : null };
  return targetsOf(result.violations.find((r) => r.id === "target-size") ?? { nodes: [] });
}

async function hitAreas(page, where, crowded, { add }) {
  const { found, unmatched } = await page.evaluate((s) => __audit.hitAreas(s), crowded);
  const rule = "target-size: touch targets must be 24 px or have space around them";
  if (unmatched.length) add("axe", "fail", rule, { targets: unmatched, where });
  for (const h of found) {
    const at = { targets: [`${h.path} (${h.width} x ${h.height} px)`], where };
    if (!h.small) add("axe", "fail", `${rule}. Over 24 px of it answers a pointer, so this may be a false alarm`, at);
    else if (h.crowded) add("hit areas", "fail", "under 24 px and too close to its neighbours", at);
    else add("hit areas", "review", "under 24 px, allowed only if the space around it is clear", at);
  }
}

async function axeCheck(target, out) {
  const looks = [
    ["light", { colorScheme: "light" }], ["dark", { colorScheme: "dark" }], ["forced colors", { forcedColors: "active" }],
  ];
  for (const [look, options] of looks)
    await withPage(target, { ...options, ready: target.ready }, async (page) => {
      for (const width of [1280, 390]) {
        await page.setViewportSize({ width, height: DESKTOP.height });
        await page.waitForTimeout(250);
        const where = `${look} ${width}`;
        const crowded = await axeAndContrast(page, where, out);
        if (look === "light") await hitAreas(page, where, crowded, out);
        else await out.shot(page, where);
      }
      await page.setViewportSize(DESKTOP);
      await page.evaluate(() => __audit.openDetails());
      await page.waitForTimeout(250);
      const where = `${look} 1280, disclosures open`;
      const crowded = await axeAndContrast(page, where, out);
      if (look === "light") await hitAreas(page, where, crowded, out);
    });
}

// A page sees only the frame element as focused, so ask the frame which of its controls has focus.
async function stopInFrame(frame) {
  const owner = (await frame.evaluateHandle(() => __audit.active())).asElement();
  const child = await owner?.contentFrame();
  if (!child) return null;
  await child.evaluate(install);
  const own = await child.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    return __audit.stop();
  });
  const stop = (await stopInFrame(child)) ?? { ...own, frame: child };
  return stop.path ? { ...stop, path: `${await owner.evaluate((el) => __audit.pathOf(el))} ${stop.path}` } : null;
}

async function toPage(page, frame, { clip, edge }) {
  const root = await frame.$(":root");
  const [onPage, inFrame] = [await root.boundingBox(), await root.evaluate((el) => el.getBoundingClientRect().toJSON())];
  const { width, height } = page.viewportSize();
  const scale = onPage.width / inFrame.width;
  const left = onPage.x + (clip.x - inFrame.x) * scale, top = onPage.y + (clip.y - inFrame.y) * scale;
  const x = Math.max(0, left), y = Math.max(0, top);
  return { edge: edge * scale, clip: { x, y, width: Math.min(width, left + clip.width * scale) - x, height: Math.min(height, top + clip.height * scale) - y } };
}

async function focusMark(page, stop) {
  for (let looks = 1; ; looks++) {
    const seen = await seeWithWithoutAndWithFocus(page, stop);
    if (!seen) return "unknown";
    const mark = markOf(seen);
    const pageStoodStill = seen.on.data.equals(seen.again.data);
    if (mark === "clear" || pageStoodStill || looks === MOST_LOOKS) return mark;
  }
}

async function seeWithWithoutAndWithFocus(page, { frame, index }) {
  const spot = await frame.evaluate((i) => __audit.focusStop(i), index);
  if (!spot) return null;
  const { clip, edge } = await toPage(page, frame, spot);
  if (clip.width <= 0 || clip.height <= 0) return null;
  const look = async () => pixels(await page.screenshot({ clip, animations: "disabled" }));
  const on = await look();
  await frame.evaluate(() => __audit.blurStop());
  const off = await look();
  await frame.evaluate((i) => __audit.focusStop(i), index);
  const again = await look();
  await frame.evaluate(() => __audit.blurStop());
  return { on, off, again, edge };
}

function markOf({ on, off, again, edge }) {
  let changed = 0, strong = 0;
  for (let i = 0; i < on.data.length; i += on.channels) {
    const [a, b, c] = [on, off, again].map(({ data }) => data.subarray(i, i + 3));
    const comesWithTheFocus = !a.equals(b) && !c.equals(b);
    if (!comesWithTheFocus) continue;
    changed++;
    if (ratio(luminance(...a), luminance(...b)) >= 3) strong++;
  }
  if (!changed) return "none";
  return strong >= edge ? "clear" : "faint";
}

async function namesOfControls(page) {
  const cdp = await page.context().newCDPSession(page);
  try {
    const { nodes } = await cdp.send("Accessibility.getFullAXTree");
    const named = new Map(nodes.map((n) => [n.backendDOMNodeId, n.name?.value ?? ""]));
    const { result } = await cdp.send("Runtime.evaluate", { expression: "__audit.lists.controls" });
    const { result: entries } = await cdp.send("Runtime.getProperties", { objectId: result.objectId, ownProperties: true });
    const names = [];
    for (const e of entries.filter((e) => /^\d+$/.test(e.name))) {
      const { node } = await cdp.send("DOM.describeNode", { objectId: e.value.objectId });
      names[e.name] = (named.get(node.backendNodeId) ?? "").replace(/\s+/g, " ").trim();
    }
    return names;
  } finally {
    await cdp.detach();
  }
}

async function describeLastStop(cdp) {
  const { result } = await cdp.send("Runtime.evaluate", { expression: "__audit.lists.stops.at(-1)" });
  const { nodes } = await cdp.send("Accessibility.getPartialAXTree", { objectId: result.objectId, fetchRelatives: false });
  return { name: (nodes[0]?.name?.value ?? "").replace(/\s+/g, " ").trim(), role: nodes[0]?.role?.value };
}

async function walk(page, where, { add }) {
  const cdp = await page.context().newCDPSession(page);
  await page.evaluate(() => __audit.startWalk());
  const stops = [];
  let last = -1, inside = 0, blanks = 0, trapped = false;
  for (let i = 0; ; i++) {
    if (i === MAX_STOPS) {
      add("keyboard", "review", `the walk gave up after ${MAX_STOPS} presses of Tab`, { where });
      break;
    }
    await page.keyboard.press("Tab");
    const stop = await page.evaluate(() => __audit.stop());
    if (!stop) {
      if (++blanks === 2) break;
      continue;
    }
    if (stop.path) stops.push({ ...stop, inFrame: [], ...(await describeLastStop(cdp)) });
    const inFrame = await stopInFrame(page.mainFrame()).catch(() => null);
    if (inFrame) {
      stops[stop.index].inFrame.push(inFrame);
      inside = 0;
    }
    if (!stop.path) {
      if (stop.index === last && stop.inner && ++inside < 50) continue;
      trapped = stop.index !== 0 || (stops.length === 1 && !blanks);
      if (trapped) add("keyboard", "fail", "focus is trapped: Tab does not move past it", { targets: [stops[stop.index].path], where });
      break;
    }
    last = stop.index;
    inside = 0;
    blanks = 0;
  }
  await cdp.detach();
  for (const s of stops) {
    const at = { targets: [s.path], where };
    if (!s.name) add("names", s.control ? "fail" : "review", s.control ? "control with no name" : "focus stop with no name, not a control", at);
    if (s.offScreen) add("keyboard", "fail", "focus goes to something off the screen", at);
    else if (s.covered) add("keyboard", "fail", "focused, but covered by something else", at);
  }
  stops.forEach((s, i) => {
    const before = stops[i - 1];
    if (before && s.box.bottom <= before.box.top && s.box.left < before.box.right)
      add("keyboard", "review", "focus jumps back up the page to here", { targets: [s.path], where });
  });
  const missed = await page.evaluate(() => __audit.unreached());
  if (missed.length) add("keyboard", "fail", trapped ? "not reachable because of the trap" : "visible control Tab never reaches", { targets: missed, where });
  for (const s of stops) {
    const marks = [];
    for (const on of s.inFrame.length ? s.inFrame : [{ ...s, frame: page.mainFrame() }]) {
      const mark = await focusMark(page, on).catch((error) => {
        if (on.frame === page.mainFrame()) throw error;
        return "unknown";
      });
      const at = { targets: [on.path], where };
      if (mark === "none" && !on.offScreen) add("keyboard", "fail", "nothing on screen changes when it has focus", at);
      if (mark === "faint") add("keyboard", "review", "the focus mark is small or under 3:1", at);
      if (mark === "unknown") add("keyboard", "review", "could not be focused again to judge its focus mark", at);
      marks.push(mark);
    }
    s.focus = ["none", "unknown", "faint", "clear"].find((mark) => marks.includes(mark));
  }
  return stops.map(({ path, name, role, focus }) => ({ path, name, role, focus }));
}

async function repeatedNames(page, where, { add }) {
  const controls = await page.evaluate(() => __audit.controls());
  const names = await namesOfControls(page);
  const byName = Map.groupBy(controls.map((c, i) => ({ ...c, name: names[i].replace(/^[^\p{L}\p{N}]+(?=.*[\p{L}\p{N}])|(?<=[\p{L}\p{N}].*)[^\p{L}\p{N}]+$/gu, "") })).filter((c) => c.name), (c) => c.name.toLowerCase());
  for (const same of byName.values()) {
    const oneLink = same.every((c) => c.href && c.href === same[0].href);
    if (same.length > 1 && !oneLink)
      add("names", "fail", `${same.length} controls share the name "${same[0].name}" but do different things`, { targets: same.map((c) => c.path), where });
  }
}

async function keyboardCheck(target, out) {
  for (const [where, width, open] of [["1280", 1280, false], ["390", 390, false], ["1280, disclosures open", 1280, true]])
    await withPage(target, { viewport: { width, height: DESKTOP.height } }, async (page) => {
      if (open) await page.evaluate(() => __audit.openDetails());
      await repeatedNames(page, where, out);
      out.measures.keyboard[where] = await walk(page, where, out);
    });
}

async function noScriptCheck(target, { add, measures, shot }) {
  const on = await withPage(target, {}, readPage);
  await withPage(target, { javaScriptEnabled: false }, async (page) => {
    const off = await readPage(page);
    await shot(page, "no JavaScript");
    const main = [...on.values()].filter((b) => b.main && !b.control);
    const lost = main.filter((b) => !off.has(b.key));
    const size = (list) => list.reduce((n, b) => n + b.key.length, 0);
    const share = size(main) ? size(lost) / size(main) : 0;
    measures.noScript = { mainCharacters: size(main), lostCharacters: size(lost) };
    if (lost.length) {
      const broken = share > 0.1 || lost.some((b) => b.heading);
      const sample = lost.slice(0, 3).map((b) => `"${b.text.slice(0, 40)}"`).join(", ");
      add("no JavaScript", broken ? "fail" : "review", `${Math.round(share * 100)}% of the main text is missing: ${sample}`, { targets: lost.map((b) => b.path) });
    } else if (!main.length) add("no JavaScript", "review", "the page has no readable main text, with or without JavaScript");
    await page.evaluate(() => __audit.openDetails());
    const dead = await page.evaluate(() => __audit.deadControls());
    measures.noScript.deadControls = dead.filter((d) => d.certain).length;
    const list = (certain) => dead.filter((d) => d.certain === certain);
    const labels = (found) => found.slice(0, 5).map((d) => d.label).join(", ") + (found.length > 5 ? ", ..." : "");
    if (list(true).length) add("no JavaScript", "fail", `${plural(list(true).length, "control")} shown that can do nothing: ${labels(list(true))}`, { targets: list(true).map((d) => d.path) });
    if (list(false).length) add("no JavaScript", "review", `${plural(list(false).length, "control")} that may do nothing, such as a field outside a form or a link to #: ${labels(list(false))}`, { targets: list(false).map((d) => d.path) });
  });
}

async function motionCheck(target, { add, measures, shot }) {
  const usual = await withPage(target, { reducedMotion: "no-preference" }, readPage);
  await withPage(target, { settle: false }, async (page) => {
    const running = new Map();
    const collect = async () => {
      for (const a of await page.evaluate(() => __audit.animations())) running.set(`${a.path} ${a.name}`, a);
    };
    await collect();
    const reduced = new Map();
    await scrollThrough(page, async () => {
      await collect();
      for (const b of await page.evaluate(() => __audit.readBlocks())) reduced.set(b.key, b);
    }, 350);
    await shot(page, "reduced motion");
    measures.stillAnimates = [...running.values()];
    for (const a of measures.stillAnimates.filter(({ properties }) => properties.length)) {
      const what = `${a.name} still ${a.moves ? "moves" : "animates"} (${a.properties.join(", ")})${a.scroll ? " with the scroll" : a.long ? " for over 5 seconds" : ""}`;
      add("reduced motion", a.moves && a.long ? "fail" : "review", what, { targets: [a.path] });
    }
    const hidden = [...usual.values()].filter((b) => !reduced.has(b.key));
    if (hidden.length)
      add("reduced motion", "fail", `text shown with motion on is hidden: ${hidden.slice(0, 3).map((b) => `"${b.text.slice(0, 40)}"`).join(", ")}`, { targets: hidden.map((b) => b.path) });
    if (!running.size) {
      const before = await page.screenshot({ fullPage: true, animations: "allow" });
      await page.waitForTimeout(700);
      if (!before.equals(await page.screenshot({ fullPage: true, animations: "allow" })))
        add("reduced motion", "review", "something on screen still changes, and no CSS or Web Animation explains it");
    }
  });
}

async function layoutAt(page, where, { add, shot }) {
  const { wide, culprits } = await page.evaluate(() => __audit.overflow());
  if (wide) add("layout", "fail", `the page scrolls sideways by ${wide} px`, { targets: culprits, where });
  for (const c of await page.evaluate(() => __audit.clippedText()))
    add("layout", c.certain ? "fail" : "review", c.certain ? "text is cut off" : "text is cut off, perhaps on purpose", { targets: [`${c.path} "${c.text}"`], where });
  await shot(page, where);
}

async function layoutCheck(target, out) {
  await withPage(target, {}, async (page) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: DESKTOP.height });
      await page.waitForTimeout(250);
      await layoutAt(page, `${width} px`, out);
    }
  });
  // A 1280 x 900 window at 200 percent zoom has half the CSS pixels at twice the density.
  await withPage(target, { viewport: { width: 640, height: 450 }, deviceScaleFactor: 2 }, (page) => layoutAt(page, "200 percent zoom", out));
}

function observe() {
  const seen = (window.__speed = { lcp: null, shifts: [], fonts: [] });
  new PerformanceObserver((list) => { seen.lcp = list.getEntries().at(-1); }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((list) => seen.shifts.push(...list.getEntries().filter((e) => !e.hadRecentInput))).observe({ type: "layout-shift", buffered: true });
  document.fonts.addEventListener("loadingdone", (e) => seen.fonts.push({ at: performance.now(), families: e.fontfaces.map((f) => f.family) }));
}

function readSpeed() {
  const { lcp, shifts, fonts } = window.__speed;
  const box = (r) => [r.x, r.y, r.width, r.height].map(Math.round).join(" ");
  let cls = 0, session = 0, start = 0, last = 0;
  for (const s of shifts) {
    if (!session || s.startTime - last > 1000 || s.startTime - start > 5000) [session, start] = [0, s.startTime];
    session += s.value;
    last = s.startTime;
    cls = Math.max(cls, session);
  }
  const { domainLookupStart, connectEnd } = performance.getEntriesByType("navigation")[0];
  return {
    connection: connectEnd - domainLookupStart,
    lcp: lcp && {
      ms: lcp.startTime, element: __audit.pathOf(lcp.element), url: lcp.url,
      decorative: Boolean(lcp.element?.closest("[aria-hidden=true]")),
    },
    cls,
    shifts: shifts.map((s) => {
      const font = fonts.findLast((f) => f.at <= s.startTime + 50 && s.startTime - f.at < 1000);
      return {
        value: s.value, ms: Math.round(s.startTime), fonts: font ? [...new Set(font.families)] : [],
        moved: s.sources.map((q) => ({ path: __audit.pathOf(q.node), from: box(q.previousRect), to: box(q.currentRect) })),
      };
    }),
  };
}

const KINDS = { Document: "html", Stylesheet: "css", Script: "js", Font: "fonts", Image: "images" };

async function speedRun(target) {
  const requests = new Map();
  const before = async (page) => {
    await page.addInitScript(observe);
    const cdp = await page.context().newCDPSession(page);
    cdp.on("Network.requestWillBeSent", (e) => requests.set(e.requestId, { kind: KINDS[e.type] ?? "other", bytes: 0 }));
    cdp.on("Network.loadingFinished", (e) => { if (requests.has(e.requestId)) requests.get(e.requestId).bytes = e.encodedDataLength; });
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditionsByRule", { matchedNetworkConditions: [{ urlPattern: "", ...NETWORK }] });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU_SLOWDOWN });
  };
  return withPage(target, { ...PHONE, reducedMotion: "no-preference", before }, async (page) => {
    await page.waitForTimeout(1500);
    const bytes = { html: 0, css: 0, js: 0, fonts: 0, images: 0, other: 0 };
    for (const r of requests.values()) bytes[r.kind] += r.bytes;
    bytes.total = Object.values(bytes).reduce((a, b) => a + b, 0);
    return { ...(await page.evaluate(readSpeed)), bytes };
  });
}

/** The number stands for the site, so the time that this computer needs to connect comes off. */
export function largestPaint(runs) {
  const timed = runs.filter((r) => r.lcp).map(({ lcp, connection }) => ({ ...lcp, ms: lcp.ms - connection, withConnection: lcp.ms }));
  const times = timed.map(({ ms }) => ms), middle = timed.find(({ ms }) => ms === median(times));
  return middle && { ...middle, range: [Math.min(...times), Math.max(...times)] };
}

export function lateBy(url, { ms, withConnection }) {
  const goal = GOALS.lcpMsOfPage[pathOf(url)] ?? GOALS.lcpMs, inSeconds = (time) => (time / 1000).toFixed(2);
  return ms > goal && `LCP ${inSeconds(ms)} s, over the ${goal / 1000} s goal, and ${inSeconds(withConnection)} s with the connection of this computer`;
}

async function speedCheck(target, { add, measures }) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) runs.push(await speedRun(target));
  const paint = largestPaint(runs);
  const cls = median(runs.map((r) => r.cls));
  const kib = Object.fromEntries(Object.keys(runs[0].bytes).map((k) => [k, Math.round((median(runs.map((r) => r.bytes[k])) / 1024) * 10) / 10]));
  measures.speed = {
    lcpMs: paint ? Math.round(paint.ms) : null, lcpWithConnectionMs: paint ? Math.round(paint.withConnection) : null, lcpRange: paint?.range.map(Math.round) ?? null,
    lcpElement: paint?.element ?? null, cls: Math.round(cls * 10000) / 10000, kib, runs,
  };
  if (!paint) add("speed", "review", "the browser reported no largest paint");
  else {
    const late = lateBy(target.url, paint);
    if (late) add("speed", "warn", late, { targets: [paint.element] });
    if (paint.decorative) add("speed", "warn", "the largest paint is hidden from screen readers, so it is decoration, not content", { targets: [paint.element] });
  }
  const moved = Map.groupBy(runs.flatMap((r, run) => r.shifts.flatMap((s) => s.moved.map((m) => ({ ...m, run, fonts: s.fonts })))), (m) => m.path);
  if (Math.max(...runs.map((r) => r.cls)) > GOALS.cls) {
    const fonts = [...new Set([...moved.values()].flat().flatMap((m) => m.fonts))];
    const cause = fonts.length ? `, right after a font loaded (${fonts.join(", ")})` : "";
    add("speed", "warn", `layout shift ${cls.toFixed(4)}, goal ${GOALS.cls}${cause}`, {
      targets: [...moved].map(([path, list]) => `${path} (${new Set(list.map((m) => m.run)).size} of ${RUNS} runs, ${list[0].from} to ${list[0].to})`),
    });
  }
  const { total: _, ...kinds } = kib, line = target.line ?? readWeights().loadedByPhone[pathOf(target.url)];
  const over = line && overLine(kinds, line);
  if (over) add("weight", "warn", over);
}

export const CHECKS = {
  axe: axeCheck, keyboard: keyboardCheck, "no JavaScript": noScriptCheck, "reduced motion": motionCheck, layout: layoutCheck, speed: speedCheck,
};
