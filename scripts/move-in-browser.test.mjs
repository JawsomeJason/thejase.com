import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import playwright from "playwright";
import sharp from "sharp";
import { PAGES, brands, home, inBrowser } from "./in-browser.mjs";
import { faultsOnWay } from "./move-way.mjs";
import { cornerOf, floatsOf, held, jump, prepare, pressBack, pressTile, readAt, settle } from "./move-parts.mjs";
import { reasonToSkipSpeedRun } from "./speed-on-call.mjs";

test("a tile leads to its page and back, and the arrow keys go through all pages and back", async () => {
  const [wrong] = await inBrowser("chromium", ["/"], async (page) => {
    const wrong = [];
    const arrives = (address) => page.waitForURL(home + address, { timeout: 15_000 }).catch(() => wrong.push(`${address}: did not arrive, stands at ${page.url()}`));
    const settle = () => page.waitForTimeout(700);
    await page.goto(home);
    await page.click(`.tile[data-brand="${brands[0]}"] > a`);
    await arrives(`/${brands[0]}/`);
    await settle();
    await page.click("[data-wall]");
    await page.waitForURL(({ pathname }) => pathname === "/");
    await page.goto(`${home}/${brands[0]}/`);
    for (const address of PAGES.slice(2)) {
      await settle();
      await page.keyboard.press("ArrowRight");
      await arrives(address);
    }
    for (const address of PAGES.slice(0, -1).reverse()) {
      await settle();
      await page.keyboard.press("ArrowLeft");
      await arrives(address);
    }
    return wrong;
  });
  assert.deepEqual(wrong, []);
});

test("back on the wall the Tab key shows its ring, also after the mouse has moved", async () => {
  const [rings] = await inBrowser("chromium", ["/"], async (page) => {
    const link = `.tile[data-brand="${brands[0]}"] > a`;
    const hasRing = () => page.evaluate((link) => {
      const at = document.querySelector(link), tile = at.parentElement;
      return at === document.activeElement && (getComputedStyle(tile).outlineStyle !== "none" || !["none", "normal"].includes(getComputedStyle(tile, "::after").content));
    }, link);
    await page.goto(home);
    await page.click(link);
    await page.waitForURL(`${home}/${brands[0]}/`);
    await page.waitForTimeout(700);
    await page.click("[data-wall]");
    await page.waitForURL(({ pathname }) => pathname === "/");
    await page.waitForTimeout(900);
    const atRest = await hasRing();
    await page.mouse.move(5, 5);
    await page.mouse.move(9, 9);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await page.waitForTimeout(300);
    return { atRest, byKeys: await hasRing() };
  });
  assert.deepEqual(rings, { atRest: false, byKeys: true });
});

/** What hangs over the picture of a tile and has no place on the page, so it goes with the picture and fades with it. Everything else has to land on the same thing on the page. */
const SINKS = {
  kickstarter: [".save", ".card"],   // the page shows the whole form
  hgtv: ["h4 (1)"],   // on its way it would cross the words beside it
  "diy-network": ["h4 (1)"],   // the same
  unicycle: ["h1", ".app"],   // the page shows an editor
  brightwheel: ["h1", ".card", ".go > .btn:first-child"],   // the page shows an extension
  pagerduty: [".sub", "h1", ".go .btn (1)", ".go .btn (2)"],   // the page shows a schedule
  "hunters-alley": [".love, .price (1)", ".love, .price (2)", "img", ".hand"],   // the page shows an event
  "travel-channel": ["h4 (1)"],   // the page shows a map
  "great-american-country": [".cap", ".search"],   // the page shows a table of dates
};
const MOST = { px: 1, corner: 1.5, changed: 7, pictures: 14 };
const WINDOW = { width: 1512, height: 830 };
const CHANGES = new Set(["transform", "clipPath", "opacity"]);

const boxOfClip = ({ clip, box, isWhole }) => {
  const { left, top, right, bottom } = cornerOf(clip, [0, 0, 0]);
  return [left + (isWhole ? 0 : box[0]), top + (isWhole ? 0 : box[1]), -right - left, bottom - top];
};
/** Far below the window nothing is drawn. */
const inView = ([x, y, width, height]) => [x, Math.max(y, 0), width, Math.min(y + height, WINDOW.height) - Math.max(y, 0)];
/** How much of a place looks clearly different, in percent. At a sixth of the size a finer grain of a photograph does not count, and a lost slope, shade or color does. */
const changedIn = async (before, after, [x, y, width, height]) => {
  const [left, top] = [x, y].map((edge) => Math.max(0, Math.round(edge)));
  const place = { left, top, width: Math.round(Math.min(x + width, WINDOW.width) - left), height: Math.round(Math.min(y + height, WINDOW.height) - top) };
  const [a, b] = await Promise.all([before, after].map(async (picture) => sharp(await sharp(picture).extract(place).toBuffer()).resize(Math.round(place.width / 6)).removeAlpha().raw().toBuffer()));
  let changed = 0;
  for (let at = 0; at < a.length; at += 3) if ([0, 1, 2].some((ink) => Math.abs(a[at + ink] - b[at + ink]) > 24)) changed++;
  return (300 * changed) / a.length;
};

async function faultsOf(page, company, floats) {
  const faults = [];
  const say = (way, what) => faults.push(`${company}, ${way}: ${what}`);
  const near = (way, what, one, other, most = MOST.px) => {
    const far = jump(one, other);
    if (far === null || !(far <= most)) say(way, `${what} jumps by ${far?.toFixed(1)} px`);
  };
  const common = async (way, { names }) => {
    if (names.length > MOST.pictures) say(way, `${names.length} pictures to take, and ${MOST.pictures} is the most: ${names.join(", ")}`);
    for (const [name, keys] of Object.entries(await page.evaluate(() => _lever.changes()))) for (const key of keys) if (!CHANGES.has(key)) say(way, `${name} changes ${key}, which waits for the main thread. Use a transform, a clip-path or an opacity.`);
  };

  const { live, picture } = await pressTile(page, company, floats, { shot: true, wait: 1300 });
  let state = await held(page, `/${company}/`);
  if (state !== "held") return [`${company}, in: ${state}`];
  const { places: left } = JSON.parse(await page.evaluate(() => sessionStorage.getItem("lever-left")));
  const start = await readAt(page, 0);
  await common("in", start);
  const first = await page.screenshot();
  const end = await readAt(page, 0.99999);
  const rest = await settle(page, company, floats);
  near("in", "the color starts beside the tile and", live.color, boxOfClip(start.groups["tile-color"]));
  near("in", "the logo starts beside its place and", live.logo, start.groups["tile-logo"].box);
  near("in", "the picture starts beside its place and", live.work, start.groups["tile-work"].box);
  if (Math.abs(live.radius.work - cornerOf(start.groups["tile-work"].clip, [0, 0, 0]).radius) > MOST.corner) say("in", `the picture has a corner of ${live.radius.work} px on the tile, and another one in the move`);
  near("in", "the color ends beside the card and", inView(boxOfClip(end.groups["tile-color"])), inView(rest.color));
  near("in", "the logo ends beside its place and", end.groups["tile-logo"].incoming, rest.logo);
  near("in", "the picture ends beside the window and", end.groups["tile-work"].incoming, rest.work);
  for (const [at, { piece, box }] of live.floating.entries()) {
    const { group } = left.floating[at] ?? {};
    const sinks = SINKS[company]?.includes(piece);
    if (!start.groups[group]) { say("in", `"${piece}" hangs over the picture and is not named in the move, so it is pressed flat. See floating() in src/scripts/move.js.`); continue; }
    near("in", `"${piece}" starts beside its place and`, box, start.groups[group].box);
    const lands = end.groups[group].arrives;
    if (!lands && !sinks) say("in", `"${piece}" has no place on the page. Give the page the same thing, or declare in SINKS of this test that it sinks into the picture.`);
    if (lands && sinks) say("in", `"${piece}" lands on the page, so take it out of SINKS of this test.`);
    if (lands) near("in", `"${piece}" ends beside its place and`, end.groups[group].incoming, rest.landed[group]);
  }
  for (const piece of SINKS[company] ?? []) if (!live.floating.some((one) => one.piece === piece)) say("in", `"${piece}" hangs over nothing any more, so take it out of SINKS of this test.`);
  const lost = await changedIn(picture, first, live.color);
  if (lost > MOST.changed) say("in", `${lost.toFixed(0)} percent of the tile flash: they look different in the first picture of the move`);
  for (const name of await page.evaluate(() => _lever.left())) say("in", `a name stays behind: ${name}`);

  await page.mouse.move(2, 2);
  const leaves = await pressBack(page, company, []);
  state = await held(page, "/");
  if (state !== "held") return [...faults, `${company}, back: ${state}`];
  const away = await readAt(page, 0);
  await common("back", away);
  const home = await readAt(page, 0.99999);
  const last = await page.screenshot();
  const shut = await settle(page, company, []);
  await page.waitForTimeout(150);
  near("back", "the color starts beside the card and", inView(leaves.live.color), inView(boxOfClip(away.groups["tile-color"])));
  near("back", "the logo starts beside its place and", leaves.live.logo, away.groups["tile-logo"].box);
  near("back", "the picture starts beside the window and", leaves.live.work, away.groups["tile-work"].box);
  near("back", "the color ends beside the tile and", boxOfClip(home.groups["tile-color"]), shut.color);
  near("back", "the logo ends beside its place and", home.groups["tile-logo"].incoming, shut.logo);
  const popped = await changedIn(last, await page.screenshot(), shut.color);
  if (popped > MOST.changed) say("back", `${popped.toFixed(0)} percent of the tile look different when the move is over`);
  for (const name of await page.evaluate(() => _lever.left())) say("back", `a name stays behind: ${name}`);
  return faults;
}

test("every part of a tile starts where the tile showed it and ends where the page has it, for all tiles, in and back", async () => {
  const waiting = [...brands];
  const faults = [];
  /* A browser each, because one browser with several moves at once can lose the pictures of a page. */
  await Promise.all(Array.from({ length: 3 }, async () => {
    const browser = await playwright.chromium.launch();
    try {
      while (waiting.length) {
        const company = waiting.shift();
        const look = async () => {
          const page = await browser.newPage({ viewport: WINDOW });
          await prepare(page);
          await page.goto(home);
          const found = await floatsOf(page).then((floats) => faultsOf(page, company, floats[company])).catch(({ message }) => [`${company}: ${message}`]);
          await page.close();
          return found;
        };
        /* About once in a hundred moves Chromium loses the pictures of the page that goes, and on a busy computer a page can come too late. What is wrong in the site is wrong a second time too. */
        const found = await look();
        if (found.length) faults.push(...await look());
      }
    } finally {
      await browser.close();
    }
  }));
  assert.deepEqual(faults, []);
});

/* MOVE=all looks at every tile, at three sizes and in both engines, before a release. */
const isAll = process.env.MOVE === "all";
const LOOKS = isAll
  ? ["chromium", "webkit"].flatMap((engine) => [[412, 915], [1151, 1063], [1512, 830]].flatMap(([width, height]) => brands.map((company) => ({ engine, width, height, company }))))
  : [["hgtv", 1512, 830], ["kickstarter", 1512, 830], ["kickstarter", 412, 915]].map(([company, width, height]) => ({ engine: "chromium", company, width, height }));
test("on the whole way there is one card, and it goes without a step, in and back", async () => {
  const waiting = [...LOOKS];
  const faults = [];
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (waiting.length) {
      const { engine, company, width, height } = waiting.shift();
      const browser = await playwright[engine].launch();
      const walk = async (page) => {
        await prepare(page);
        await page.goto(home);
        const top = await page.evaluate(() => document.querySelector("body > header").getBoundingClientRect().bottom);
        await pressTile(page, company, [], { wait: 1300 });
        const found = (await held(page, `/${company}/`)) === "held" ? await faultsOnWay(page, "in", top) : ["in: no move"];
        await settle(page, company, []);
        await page.waitForTimeout(400);
        await page.mouse.move(2, 2);
        await pressBack(page, company, []);
        found.push(...((await held(page, "/")) === "held" ? await faultsOnWay(page, "back", top) : ["back: no move"]));
        return found;
      };
      const look = async () => {
        const page = await browser.newPage({ viewport: { width, height } });
        const found = await walk(page).catch(({ message }) => [message.split("\n")[0]]);
        await page.close();
        return found;
      };
      if ((await look()).length) faults.push(...(await look()).map((fault) => `${company} at ${width} in ${engine}, ${fault}`));
      await browser.close();
    }
  }));
  assert.deepEqual(faults, []);
});

test("who leaves from further down a page sees the same page in the first picture of the move", async () => {
  const [lost] = await inBrowser("chromium", ["/"], async (page) => {
    await prepare(page);
    await page.setViewportSize(WINDOW);
    await page.goto(home);
    await pressTile(page, "hgtv", [], { wait: 1300 });
    await held(page, "/hgtv/");
    await settle(page, "hgtv", []);
    await page.evaluate(() => scrollTo({ top: 700, behavior: "instant" }));   // half of the logo still shows under the header
    await page.waitForTimeout(400);
    const { picture } = await pressBack(page, "hgtv", [], { shot: true });
    await held(page, "/");
    await readAt(page, 0);
    return changedIn(picture, await page.screenshot(), [0, 0, WINDOW.width, 170]);
  });
  assert.ok(lost < 1, `${lost.toFixed(0)} percent of the top of the page change at once`);
});

test("WebKit shows every picture that arrives", async () => {
  const browser = await playwright.webkit.launch();
  try {
    const page = await browser.newPage({ viewport: WINDOW });
    await prepare(page);
    await page.goto(home);
    await pressTile(page, "hgtv", []);
    assert.equal(await held(page, "/hgtv/"), "held");
    await readAt(page, 0.99999);
    const last = await page.screenshot();
    await settle(page, "hgtv", []);
    const lost = await changedIn(last, await page.screenshot(), [0, 0, WINDOW.width, WINDOW.height]);
    assert.ok(lost < 5, `${lost.toFixed(0)} percent of the page come only when the move is over`);
  } finally {
    await browser.close();
  }
});

test("in Chromium the page that goes stays until its pictures are copied, and only when there is a move", { skip: reasonToSkipSpeedRun() }, async () => {
  const [stays] = await inBrowser("chromium", ["/"], async (page) => {
    await page.addInitScript(() => {
      addEventListener("pagehide", () => { window.hides = performance.now(); }, true);
      addEventListener("load", () => addEventListener("pagehide", () => sessionStorage.setItem("stays", performance.now() - window.hides)));
    });
    const stays = () => page.evaluate(() => Number(sessionStorage.getItem("stays")));
    await page.goto(home);
    await page.reload();
    const reload = await stays();
    await page.click(`.tile[data-brand="${brands[0]}"] > a`);
    await page.waitForURL(`${home}/${brands[0]}/`);
    return { reload, move: await stays() };
  });
  assert.ok(stays.move >= 33, `the page goes after ${stays.move.toFixed(0)} ms. See the wait in src/scripts/turn.js.`);
  assert.ok(stays.reload < 20, `a reload waits for ${stays.reload.toFixed(0)} ms`);
});

test("two quick presses go two pages on and stay there, also when the page between them is late", async () => {
  const [ends] = await inBrowser("chromium", ["/"], async (page) => {
    await page.route(`**/${brands[1]}/`, async (route) => {
      await new Promise((late) => setTimeout(late, 900));
      await route.continue().catch(() => {});
    });
    await page.goto(home);
    await page.click(`.tile[data-brand="${brands[0]}"] > a`);   // the arrow keys go from page to page only on a walk that began at the wall
    await page.waitForURL(`${home}/${brands[0]}/`);
    await page.waitForTimeout(900);
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(120);
    await page.keyboard.press("ArrowRight").catch(() => {});
    await page.waitForTimeout(3000);
    return new URL(page.url()).pathname;
  });
  assert.equal(ends, `/${brands[2]}/`);
});

test("the first picture of the way back still has the color of the card", async () => {
  const browser = await playwright.chromium.launch();
  try {
    await Promise.all([["clover-health", 1151, 0], ["kickstarter", 1151, 250], ["kickstarter", 390, 0], ["hgtv", 390, 500]].map(async ([brand, width, down]) => {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.goto(`${home}/${brand}/`);
      await page.evaluate((y) => scrollTo(0, y), down);
      await page.waitForTimeout(500);
      const picture = async () => sharp(await page.screenshot({ animations: "disabled" })).removeAlpha().raw().toBuffer();
      const color = await page.evaluate(() => {
        const pen = new OffscreenCanvas(1, 1).getContext("2d");
        pen.fillStyle = getComputedStyle(document.querySelector(".part .cap")).backgroundColor;
        pen.fillRect(0, 0, 1, 1);
        return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3);
      });
      const rest = await picture();
      await page.evaluate(() => {
        const neverFinishes = new Promise(() => {});
        dispatchEvent(Object.assign(new Event("pageswap"), { viewTransition: { finished: neverFinishes }, activation: { entry: { url: `${location.origin}/` } } }));
      });
      assert.equal(await page.locator("[data-moves]").count(), 1, `${brand}: the page did not get ready for the move`);
      const held = await picture();
      const isColor = (picture, at) => color.every((value, channel) => Math.abs(picture[at + channel] - value) < 6);
      let painted = 0, kept = 0;
      for (let at = 0; at < rest.length; at += 3) if (isColor(rest, at)) { painted++; kept += isColor(held, at); }
      assert.ok(painted > 5000, `${brand} at ${width}: only ${painted} dots of the card to look at`);
      assert.ok(kept / painted > 0.98, `${brand} at ${width}, ${down} px down: ${Math.round(100 * kept / painted)} % of the color stays`);
    }));
  } finally { await browser.close(); }
});

test("no group of a move is hidden with display: none, which crashes Chromium 161", async () => {
  const hides = /::view-transition-group\([^)]*\)[^{}]*\{[^}]*display:\s*none/;
  const files = (await readdir("src", { recursive: true })).filter((file) => /\.(?:css|astro|js|ts)$/.test(file));
  const wrong = [];
  for (const file of files) if (hides.test(await readFile(`src/${file}`, "utf8"))) wrong.push(file);
  assert.deepEqual(wrong, []);
});

test("the light of the page and its foil word wait until the move is over", async () => {
  const browser = await playwright.chromium.launch({ args: ["--use-angle=metal"] });
  try {
    const page = await browser.newPage({ viewport: { width: 1151, height: 1063 } });
    await page.addInitScript(() => addEventListener("pagereveal", ({ viewTransition }) => {
      const drawings = () => document.querySelectorAll("body > canvas, h1 .word-ink canvas").length;
      viewTransition?.finished.then(() => { globalThis.drawnDuring = drawings(); });
    }));
    await page.goto(`${home}/clover-health/`);
    await page.waitForTimeout(500);
    await page.evaluate(() => document.querySelector("[data-wall]").click());
    await page.waitForURL(({ pathname }) => pathname === "/");
    await page.waitForFunction(() => "drawnDuring" in globalThis);
    assert.equal(await page.evaluate(() => globalThis.drawnDuring), 0, "a drawing started while the card still moved");
    await page.waitForFunction(() => document.querySelector("body > canvas, h1 .word-ink canvas"), null, { timeout: 10_000 });
  } finally { await browser.close(); }
});

test("WebKit: a page that is busy when it comes does not eat its move", async () => {
  const browser = await playwright.webkit.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1151, height: 1063 } });
    await page.addInitScript(() => addEventListener("pagereveal", ({ viewTransition }) => viewTransition?.ready.then(() => {
      const card = document.getAnimations().find(({ effect }) => effect.pseudoElement === "::view-transition-image-pair(tile-color)");
      let frames = 0;
      const work = () => requestAnimationFrame(() => {
        const until = performance.now() + 120;
        while (performance.now() < until);
        if (++frames < 3) return work();
        setTimeout(() => { globalThis.goneMs = card.currentTime ?? Infinity; });
      });
      work();
    })));
    await page.goto(`${home}/clover-health/`);
    await page.waitForTimeout(500);
    await page.evaluate(() => document.querySelector("[data-wall]").click());
    await page.waitForURL(({ pathname }) => pathname === "/");
    await page.waitForFunction(() => "goneMs" in globalThis);
    const gone = await page.evaluate(() => globalThis.goneMs);
    assert.ok(gone < 90, `after three busy frames ${Math.round(gone)} ms of the move are gone`);
    await page.waitForFunction(() => !document.activeViewTransition, null, { timeout: 10_000 });
  } finally { await browser.close(); }
});

for (const [name, change] of [
  ["a window that is taller now", (page) => page.setViewportSize({ width: 1151, height: 2600 })],
  ["a page without moves", (page) => page.emulateMedia({ reducedMotion: "reduce" })],
]) test(`the table is there at once in ${name}`, async () => {
  const browser = await playwright.chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1151, height: 1063 } });
    await page.addInitScript(() => addEventListener("pagereveal", () => requestAnimationFrame(() => { globalThis.shown = [...document.querySelectorAll(".table > *")].filter((one) => one.offsetHeight).length; })));
    await page.goto(home);
    await page.waitForTimeout(700);
    await page.evaluate(() => document.querySelector("#clover-health > a").click());
    await page.waitForURL(({ pathname }) => pathname === "/clover-health/");
    await page.waitForTimeout(900);
    await change(page);
    await page.evaluate(() => document.querySelector("[data-wall]").click());
    await page.waitForURL(({ pathname }) => pathname === "/");
    await page.waitForFunction(() => "shown" in globalThis);
    assert.ok(await page.evaluate(() => globalThis.shown) > 0, "the place of the table is empty");
  } finally { await browser.close(); }
});

test("on the way back the table below the wall is away until the move is over, and the page is as long as it was", async () => {
  const browser = await playwright.chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1151, height: 1063 } });
    const look = () => page.evaluate(() => ({ tall: document.documentElement.scrollHeight, things: [...document.querySelectorAll(".table > *")].map((one) => [one.tagName, Math.round(one.getBoundingClientRect().height)].join(" ")) }));
    await page.addInitScript(() => addEventListener("pagereveal", ({ viewTransition }) => viewTransition?.ready.then(() => {
      globalThis.during = { tall: document.documentElement.scrollHeight, shown: [...document.querySelectorAll(".table > *")].filter((one) => one.offsetHeight).length };
    })));
    await page.goto(home);
    await page.waitForTimeout(1500);
    const before = await look();
    await page.evaluate(() => document.querySelector("#clover-health > a").click());
    await page.waitForURL(({ pathname }) => pathname === "/clover-health/");
    await page.waitForTimeout(900);
    await page.evaluate(() => document.querySelector("[data-wall]").click());
    await page.waitForURL(({ pathname }) => pathname === "/");
    await page.waitForFunction(() => globalThis.during && !document.activeViewTransition);
    await page.waitForTimeout(1500);
    assert.deepEqual(await page.evaluate(() => globalThis.during), { tall: before.tall, shown: 0 });
    assert.deepEqual(await look(), before);
  } finally { await browser.close(); }
});

/* Measured on 1 January 2027: 17 to 34 ms. WebKit draws the card in the thread of the page, so a longer frame is a jump. */
const LONGEST_FRAME_MS = 60;
test("WebKit: once the card moves, no frame keeps it waiting, in two of three ways back", { skip: reasonToSkipSpeedRun() }, async () => {
  const browser = await playwright.webkit.launch();
  try {
    const longest = [];
    for (let run = 0; run < 3; run++) {
      const page = await browser.newPage({ viewport: { width: 1151, height: 1063 } });
      await page.addInitScript(() => addEventListener("pagereveal", ({ viewTransition }) => viewTransition?.ready.then(() => {
        const card = document.getAnimations().find(({ effect }) => effect.pseudoElement === "::view-transition-image-pair(tile-color)");
        const shown = [];
        const note = () => requestAnimationFrame(() => {
          if (card.playState === "finished" || card.currentTime === null) return void (globalThis.shown = shown);
          if (card.currentTime > 0) shown.push(performance.now());
          note();
        });
        note();
      })));
      await page.goto(home);
      await page.waitForTimeout(700);
      await page.evaluate(() => document.querySelector("#clover-health > a").click());
      await page.waitForURL(({ pathname }) => pathname === "/clover-health/");
      await page.waitForTimeout(1200);
      await page.evaluate(() => document.querySelector("[data-wall]").click());
      await page.waitForURL(({ pathname }) => pathname === "/");
      const shown = await (await page.waitForFunction(() => location.pathname === "/" && globalThis.shown)).jsonValue();
      longest.push(shown.length < 10 ? Infinity : Math.max(...shown.slice(1).map((at, i) => at - shown[i])));
      await page.close();
    }
    assert.ok(longest.filter((one) => one < LONGEST_FRAME_MS).length >= 2, `the longest frames of three ways back are ${longest.map(Math.round).join(", ")} ms`);
  } finally { await browser.close(); }
});
