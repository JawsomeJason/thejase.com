import { brands, home } from "./in-browser.mjs";

export const WIDTHS = Array.from({ length: 41 }, (_, i) => 320 + 40 * i);
const HEIGHT = 1063;
const MOST_CUT_PX = 3;
/* The room that a home page may leave under its last word. The dark end of Humu has 150 px of its own. */
const MOST_EMPTY_PX = 160;
/* From this width on, a window has its wide layout, with room for all tabs of a row. In a narrower one the cut tab says that the row slides. */
const WIDE_PX = 700;
const ROW_PX = 60;
/* The sixteen categories of Kickstarter need 1160 px, and the cut word says that the row slides. */
const MAY_SLIDE = "[aria-label=Categories] > ul";
const MOST_EMPTY_IN_A_PIECE_PX = 48;
const PAGES_AT_ONCE = 6;
/** What has no script, so it never says that it is ready: the old home pages, and the headings of Humu. */
const STILL = ".old, .section-headings";

/** Runs in the page: each thing with words, a picture or a use, against what clips it from the side, and each control that wrapped out of its row.
 *  A row that scrolls sideways, except a row of controls in a wide window, a photo in a smaller box, a line that ends in an ellipsis and words that a picture stands for are not cut. */
export function cutIn(host, most, wide, row, maySlide) {
  const found = new Map(), clips = new Map(), root = host.shadowRoot;
  const frame = host.closest(".window").getBoundingClientRect();
  const styleOf = (element) => {
    if (!clips.has(element)) {
      const { overflowX, visibility, textOverflow, textIndent, clipPath, opacity } = getComputedStyle(element);
      clips.set(element, { overflowX, textOverflow, isReplaced: parseFloat(textIndent) < -500, isHidden: visibility !== "visible" || opacity === "0" || clipPath.startsWith("inset(50%") });
    }
    return clips.get(element);
  };
  const boxOf = (element) => {
    if (element.matches("img, svg, video, button, input, select, textarea")) return element.getBoundingClientRect();
    const words = [...element.childNodes].filter((node) => node.nodeType === 3 && node.data.trim());
    if (!words.length) return;
    const range = document.createRange();
    range.setStartBefore(words[0]);
    range.setEndAfter(words.at(-1));
    return range.getBoundingClientRect();
  };
  for (const element of root.querySelectorAll("*")) {
    if (element.closest("svg") && !element.matches("svg")) continue;
    if (element.closest("[aria-hidden=true], [hidden], style, script")) continue;
    if (!element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    let box = boxOf(element);
    if (!box || box.width < 2 || box.height < 2) continue;
    const isPicture = element.matches("img, video, svg");
    let left = -Infinity, right = Infinity, isSeen = !styleOf(element).isReplaced, isUnder = false, by;
    const cut = () => Math.round(Math.max(left - box.left, box.right - right));
    const goOnWith = (around) => {
      box = around.getBoundingClientRect();
      [left, right] = [-Infinity, Infinity];
    };
    for (let around = element; around && isSeen; around = around.parentElement) {
      const style = styleOf(around);
      if (style.isHidden) isSeen = false;
      if (style.overflowX === "visible") continue;
      if (style.textOverflow === "ellipsis" || (isPicture && !around.querySelector("a, button, p, li, h2, h3"))) { goOnWith(around); continue; }
      const clip = around.getBoundingClientRect();
      if (element.matches("a, button") && clip.height > most && clip.height <= row && box.top >= clip.bottom) {
        [isUnder, by] = [true, around.className || around.localName];
        break;
      }
      if (/auto|scroll/.test(style.overflowX) && around.scrollWidth > around.clientWidth) {
        if (frame.width >= wide && clip.height <= row && !around.matches(maySlide) && around.querySelectorAll("a, button").length > 1) [left, right, by] = [clip.left, clip.right, `${around.className || around.localName}, a row that slides`];
        if (cut() > most) break;
        goOnWith(around);
        continue;
      }
      if (clip.left > left) [left, by] = [clip.left, around.className || around.localName];
      if (clip.right < right) [right, by] = [clip.right, around.className || around.localName];
    }
    if (isSeen && !isUnder && cut() <= most) [left, right, by] = [frame.left, frame.right, "the window"];
    if (!isSeen || (!isUnder && cut() <= most)) continue;
    const name = `<${element.localName}${element.className && typeof element.className === "string" ? `.${element.className.split(" ")[0]}` : ""}> ${(element.getAttribute("aria-label") ?? element.getAttribute("alt") ?? element.textContent).trim().replace(/\s+/g, " ").slice(0, 28)}`;
    found.set(name, isUnder ? `lies under ${by}` : `${cut()} px by ${by}`);
  }
  return [...found].map(([name, how]) => ({ name, how }));
}

/** Runs in the page: how far above the end of its window the page ends. */
function endsEarlyIn(host) {
  const parts = [...host.shadowRoot.querySelectorAll("*")].filter((element) => {
    if (element.matches("style, script") || !element.checkVisibility({ visibilityProperty: true })) return false;
    return element.matches("img, svg, video") || [...element.childNodes].some((node) => node.nodeType === 3 && node.data.trim()) || (!element.children.length && getComputedStyle(element).backgroundColor !== "rgba(0, 0, 0, 0)");
  });
  return Math.round(host.closest(".slot").getBoundingClientRect().bottom - Math.max(...parts.map((element) => element.getBoundingClientRect().bottom)));
}

/** Every page of every exhibit at every width: what is cut from the side, and which page a window opens with that ends too early. */
export async function sweep(browser, { widths = WIDTHS, companies = brands, css = "" } = {}) {
  const found = [], warnings = [], sizes = { pages: 0, looks: 0 };
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const first = await context.newPage(), waiting = [];
  for (const company of companies) {
    await first.goto(`${home}/${company}/`, { waitUntil: "commit" });
    await first.waitForLoadState("domcontentloaded");
    for (let at = 0; at < await first.locator(".frame > .window").count(); at++) waiting.push({ company, at });
  }
  await first.close();
  await Promise.all(Array.from({ length: PAGES_AT_ONCE }, async () => {
    while (waiting.length) {
      const { company, at } = waiting.shift(), page = await context.newPage();
      await page.setViewportSize({ width: 1512, height: HEIGHT });
      await page.goto(`${home}/${company}/`);
      const frame = page.locator(".frame:has(> .window)").nth(at);
      await frame.evaluate((element) => element.scrollIntoView({ block: "start", behavior: "instant" }));
      if (!await frame.locator(STILL).count()) await frame.locator("[data-ready]").waitFor({ state: "attached", timeout: 15_000 }).catch(() => { throw new Error(`${company}: its window ${at + 1} did not get ready`); });
      const { name, screens } = await frame.evaluate((element, css) => {
        const host = element.querySelector("[data-slot]").firstElementChild;
        host.classList.add("used");
        host.shadowRoot.append(Object.assign(document.createElement("style"), { textContent: css }));
        return { name: element.closest(".part").id || "home-page", screens: host.screens?.names ?? [null] };
      }, css);
      sizes.pages += screens.length;
      for (const width of widths) {
        await page.setViewportSize({ width, height: HEIGHT });
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        const isOld = await frame.locator(".old").count() > 0;
        const cut = await frame.evaluate(async (element, [screens, most, mostEmpty, wide, row, maySlide, ...code]) => {
          const [cutIn, endsEarlyIn] = code.map((one) => new Function(`return ${one}`)()), host = element.querySelector("[data-slot]").firstElementChild;
          if (screens[0] !== null && host.screens.now() !== screens[0]) host.screens.show(screens[0]);
          const early = endsEarlyIn(host), all = early > mostEmpty ? [{ isEarly: true, name: "the page", how: `ends ${early} px early`, screen: null }] : [];
          for (const screen of screens) {
            if (screen !== null && host.screens.now() !== screen) host.screens.show(screen);
            for (let tries = 0; element.querySelector("output").textContent === "Loading…" && tries < 200; tries++) await new Promise((done) => setTimeout(done, 10));
            all.push(...cutIn(host, most, wide, row, maySlide).map((one) => ({ ...one, screen })));
          }
          return all;
        }, [screens, MOST_CUT_PX, isOld ? MOST_EMPTY_PX : MOST_EMPTY_IN_A_PIECE_PX, WIDE_PX, ROW_PX, MAY_SLIDE, cutIn.toString(), endsEarlyIn.toString()]);
        sizes.looks += screens.length;
        for (const one of cut) (one.isEarly && !isOld ? warnings : found).push({ ...one, exhibit: `${company}/${name}`, width });
      }
      await page.close();
    }
  }));
  await context.close();
  return { found: found.sort((a, b) => a.exhibit.localeCompare(b.exhibit) || a.width - b.width), warnings, sizes };
}

export const PLACES_TO_LOOK = [[1512, 950], [1151, 1063], [412, 915]];

/** Every window of every company, as somebody sees it who opens the page or follows a link to its section: how much of its top lies under the bar of the frame. */
export async function coveredTops(browser, { sizes = PLACES_TO_LOOK, companies = brands } = {}) {
  const covered = [], waiting = companies.flatMap((company) => sizes.map((size) => ({ company, size })));
  let looks = 0;
  await Promise.all(Array.from({ length: PAGES_AT_ONCE }, async () => {
    while (waiting.length) {
      const { company, size: [width, height] } = waiting.shift();
      const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
      await page.goto(`${home}/${company}/`);
      const parts = await page.locator(".part:has(.window)").evaluateAll((all) => all.map(({ id }) => id));
      for (const [at, id] of parts.entries()) {
        await page.goto("about:blank");
        await page.goto(`${home}/${company}/${at ? `#${id}` : ""}`);
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        const px = await page.locator(".part:has(.window)").nth(at).evaluate((part) => {
          const bar = part.querySelector(".control-tabs, .address-bar");
          return bar ? Math.round(bar.getBoundingClientRect().bottom - part.querySelector(".window").getBoundingClientRect().top) : 0;
        });
        looks++;
        if (px > 1) covered.push(`${company}${id && `#${id}`}: ${px} px at ${width} by ${height}`);
      }
      await page.close();
    }
  }));
  return { covered: covered.sort(), looks };
}
