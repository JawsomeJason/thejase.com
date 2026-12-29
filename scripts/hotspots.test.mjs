import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import { after, before, test } from "node:test";
import playwright from "playwright";

const DIST = path.join(import.meta.dirname, "../dist");
const { brands } = JSON.parse(readFileSync(path.join(import.meta.dirname, "../src/content/deck.json"), "utf8"));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json" };
const BUSY = 8;
const MOST_SCREENS = 6;
const PRESSES_PER_KIND = 2;
const GROUNDS = [0.03, 0.5, 0.97].flatMap((across) => [0.35, 0.6].map((down) => [across, down]));
const WIDE = { width: 1512, height: 830 };

let server, home;
before(async () => {
  server = createServer(({ url }, response) => {
    let file = path.join(DIST, decodeURIComponent(new URL(url, "http://site").pathname));
    if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!existsSync(file)) return response.writeHead(404).end();
    response.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
  });
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  home = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

/** Independent of hotspots.js: it looks at what a press does, not at what the script thinks. */
function eyes() {
  const LOOKS_PRESSABLE = "a, button, input, select, textarea, label, summary, video, li, img, h2, h3, [role], [tabindex], [contenteditable]";
  const top = () => document.querySelector("body > .top").getBoundingClientRect().bottom + 24;
  window.eyes = {
    away: [],
    open(at) {
      this.host = [...document.querySelectorAll(".frame")][at].querySelector("[data-ready]");
      if (!this.host) return;
      this.root = this.host.shadowRoot;
      return { name: this.host.closest(".frame").closest("section").id || "home-page", screens: this.host.screens?.names ?? [] };
    },
    list(most) {
      const alike = {}, kindOf = (thing) => [thing, thing.parentElement, thing.parentElement?.parentElement].map((one) => `${one?.localName}.${one?.className}`).join() + thing.matches("[href], :enabled, [role]");
      this.things = [...this.root.querySelectorAll(LOOKS_PRESSABLE)].filter((thing) => thing.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && (alike[kindOf(thing)] = (alike[kindOf(thing)] ?? 0) + 1) <= most);
      return this.things.map((thing) => `<${thing.localName}> ${(thing.getAttribute("aria-label") ?? thing.textContent).trim().replace(/\s+/g, " ").slice(0, 30)}`);
    },
    place(at) {
      const thing = this.things[at];
      if (!thing?.isConnected) return;
      thing.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
      const box = thing.getBoundingClientRect(), room = this.host.getBoundingClientRect();
      const foot = this.host.closest(".frame").querySelector(".play")?.getBoundingClientRect().top ?? innerHeight;
      for (const [across, down] of [[0.5, 0.5], [0.1, 0.5], [0.9, 0.5], [0.5, 0.1]]) {
        const x = box.left + box.width * across, y = box.top + box.height * down;
        if (x > room.left && x < room.right && y > Math.max(room.top, top()) && y < Math.min(room.bottom, foot, innerHeight) && thing.contains(this.root.elementFromPoint(x, y))) return { x, y };
      }
    },
    ground([across, down]) {
      const room = this.host.getBoundingClientRect(), from = Math.max(room.top, top()), to = Math.min(room.bottom, innerHeight);
      return { x: room.left + room.width * across, y: from + (to - from) * down };
    },
    state() {
      const things = [...this.root.querySelectorAll("*")];
      return {
        html: [...this.root.children].map((child) => child.innerHTML).join(),
        field: things.indexOf(this.root.activeElement?.closest("input:not([type=radio], [type=checkbox]), textarea, select, [contenteditable]")),
        look: [this.away.length, things.reduce((sum, { scrollTop, scrollLeft }) => sum + scrollTop + scrollLeft, 0), ...things.filter((thing) => thing.matches("video, input, select")).map(({ paused, muted, value, checked }) => [paused, muted, value, checked])].join(),
        lines: document.querySelectorAll(".hotspots > i").length,
      };
    },
  };
  addEventListener("click", (event) => {
    const link = event.composedPath().find((element) => element.localName === "a" && element.href);
    if (!link || (link.origin === location.origin && link.pathname === location.pathname)) return;
    event.preventDefault();
    window.eyes.away.push(link.href);
  });
  addEventListener("submit", (event) => event.preventDefault());
}

async function eachExhibit(engine, { hasScreens = false, ...options }, visit) {
  const browser = await playwright[engine].launch();
  try {
    const context = await browser.newContext({ viewport: WIDE, reducedMotion: "reduce", ...options });
    context.setDefaultTimeout(90_000);
    await context.addInitScript(eyes);
    const open = async (page, { company, at, screen }) => {
      await page.goto("about:blank");
      await page.goto(`${home}/${company}/`);
      const frame = page.locator(".frame").nth(at);
      await frame.waitFor({ state: "attached", timeout: 60000 }).catch(() => { throw new Error(`${company}: no exhibit at ${page.url()}`); });
      await frame.evaluate((element) => scrollTo({ top: scrollY + element.getBoundingClientRect().top - 60, behavior: "instant" }));
      const loads = await frame.evaluate((element) => Boolean(element.querySelector("[data-slot]")) && !element.querySelector(".old [inert]:not(:has(button))"));
      if (!loads || !await frame.locator("[data-ready]").first().waitFor({ state: "attached", timeout: 60000 }).then(() => true, () => false)) return;
      await page.waitForTimeout(150);
      if (screen) await frame.evaluate((element, name) => element.querySelector("[data-ready]").screens.show(name), screen);
      await page.waitForTimeout(100);
      return page.evaluate((index) => window.eyes.open(index), at);
    };
    const wrong = [], found = [], units = [];
    const all = async (list, work) => {
      const waiting = [...list];
      await Promise.all(Array.from({ length: BUSY }, async () => {
        while (waiting.length) {
          const unit = waiting.shift(), page = await context.newPage();
          await work(page, unit);
          await page.close();
        }
      }));
    };
    await all(brands, async (page, company) => {
      await page.goto(`${home}/${company}/`);
      for (let at = 0; at < await page.locator(".frame").count(); at++) found.push({ company, at });
    });
    await all(found, async (page, unit) => {
      const exhibit = await open(page, unit);
      if (!exhibit) return;
      const name = `${unit.company}/${exhibit.name}`;
      for (const screen of [undefined, ...hasScreens ? kinds(exhibit.screens) : []]) units.push({ ...unit, screen, name: screen ? `${name} ${screen}` : name });
    });
    await all(units, async (page, unit) => {
      page.on("popup", (popup) => { wrong.push(`${unit.name}: a new window`); popup.close(); });
      page.on("request", (request) => { if (!/^(data|blob):/.test(request.url()) && (!request.url().startsWith(home) || request.method() !== "GET")) wrong.push(`${unit.name}: asked for ${request.url()}`); });
      await open(page, unit);
      wrong.push(...await visit(page, unit.name, () => open(page, unit)));
    });
    assert.ok(units.length >= 18, `found only ${units.length} exhibits`);
    return wrong.sort();
  } finally {
    await browser.close();
  }
}

const kinds = (screens) => [...new Map(screens.toReversed().map((screen) => [screen.split("/")[0].replace(/-?\d+$/, ""), screen])).values()].slice(0, MOST_SCREENS);

async function pressAll(page, name, again, press) {
  const wrong = [];
  const list = () => page.evaluate((most) => window.eyes.list(most), PRESSES_PER_KIND);
  const tries = [...(await list()).map((thing, at) => ({ thing, at })), ...GROUNDS.map((ground) => ({ thing: "the ground", ground }))];
  let isUsed = false;
  for (const { thing, at, ground } of tries) {
    if (isUsed) {
      await again();
      await list();
    }
    isUsed = false;
    const place = await page.evaluate(([spot, index]) => (spot ? window.eyes.ground(spot) : window.eyes.place(index)), [ground, at]);
    if (!place) continue;
    /* The scroll event comes with the next frame, and it takes the outlines away. */
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    await page.evaluate(() => document.querySelector(".hotspots")?.remove());
    const was = await page.evaluate(() => window.eyes.state());
    await press(place);
    await page.waitForTimeout(60);
    let is = await page.evaluate(() => window.eyes.state());
    const hasChanged = () => is.html !== was.html || is.look !== was.look || (is.field >= 0 && is.field !== was.field);
    for (let tries = 0; tries < 20 && !hasChanged() && !is.lines; tries++) {
      await page.waitForTimeout(150);
      is = await page.evaluate(() => window.eyes.state());
    }
    const changed = hasChanged(), lit = is.lines > 0;
    isUsed = changed;
    if (changed === lit) wrong.push(`${name}: ${thing}: ${changed ? "a change and the outlines" : "nothing"}`);
  }
  const away = await page.evaluate(() => window.eyes.away);
  return [...wrong, ...away.filter((href) => !href.startsWith(home)).map((href) => `${name}: leads to ${href}`)];
}

test("each press in an exhibit either changes something or shows the hotspots", async () => {
  assert.deepEqual(await eachExhibit("chromium", { hasScreens: true }, (page, name, again) => pressAll(page, name, again, ({ x, y }) => page.mouse.click(x, y))), []);
});

test("on a phone a finger gets the same answer", async () => {
  const phone = { viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true };
  assert.deepEqual(await eachExhibit("chromium", phone, (page, name, again) => pressAll(page, name, again, ({ x, y }) => page.touchscreen.tap(x, y))), []);
});

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: Tab reaches only what one can use, and the outlines stay inside the exhibit`, async () => {
    assert.deepEqual(await eachExhibit(engine, {}, async (page, name) => {
      const wrong = [];
      await page.evaluate(() => { document.activeElement?.blur(); });
      const ground = await page.evaluate(() => window.eyes.ground([0.03, 0.6]));
      await page.mouse.click(ground.x, ground.y);
      await page.waitForTimeout(100);
      wrong.push(...await page.evaluate(() => {
        const frame = window.eyes.host.closest(".frame"), room = frame.getBoundingClientRect();
        return [...frame.querySelectorAll(".hotspots > i")].map((line) => line.getBoundingClientRect()).filter((box) => box.left < room.left - 1 || box.right > room.right + 1 || box.top < room.top - 1 || box.bottom > room.bottom + 1).map(() => "an outline past the edge");
      }));
      await page.evaluate(() => { const start = window.eyes.host.closest(".frame"); start.tabIndex = -1; start.focus({ preventScroll: true }); });
      for (let presses = 0; presses < 60; presses++) {
        await page.keyboard.press(engine === "webkit" ? "Alt+Tab" : "Tab");
        const stop = await page.evaluate(() => {
          const { host, root } = window.eyes;
          if (document.activeElement !== host) return host.closest(".frame").contains(document.activeElement) ? "" : "end";
          const at = root.activeElement;
          if (!at) return "";
          const isAlive = at.matches("a[href], button, input, select, textarea, summary, video, [contenteditable], [role=link], [role=button], [role=treeitem], [role=option], [role=tab]") && !at.matches(":disabled, [aria-disabled=true]") && !at.closest("[inert]");
          const { overflowX, overflowY } = getComputedStyle(at), scrolls = /auto|scroll/.test(overflowX + overflowY);
          return isAlive || scrolls ? "" : `Tab stops at <${at.localName}> ${at.textContent.trim().slice(0, 30)}`;
        });
        if (stop === "end") break;
        if (stop) wrong.push(stop);
      }
      return wrong.map((what) => `${name}: ${what}`);
    }), []);
  });

test("no outline comes while a story plays by itself", async () => {
  assert.deepEqual(await eachExhibit("chromium", { reducedMotion: "no-preference" }, async (page, name) => {
    await page.evaluate(() => {
      window.outlines = 0;
      new MutationObserver((records) => { window.outlines += records.flatMap(({ addedNodes }) => [...addedNodes]).filter((node) => node.className === "hotspots").length; }).observe(document.body, { subtree: true, childList: true });
    });
    await page.waitForTimeout(6000);
    return await page.evaluate(() => window.outlines) ? [`${name}: outlines while it plays`] : [];
  }), []);
});
