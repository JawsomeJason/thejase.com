import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import playwright from "playwright";
import { serve } from "./serve.mjs";

const { brands } = JSON.parse(readFileSync(new URL("../src/content/deck.json", import.meta.url), "utf8"));
const ROW = ["/", ...brands.map((company) => `/${company}/`), "/contact/"];
const ENGINES = ["chromium", "webkit", "firefox"];
/** How many visits a browser remembers. The oldest one goes first. */
const MOST_VISITS = { chromium: 50, webkit: 100, firefox: 50 };
/** header.js takes two presses within this time as a series. */
const SERIES = 500;
const STEPS = Number(process.env.WALK_STEPS ?? 40);
const SEED = Number(process.env.WALK_SEED ?? Date.now() % 1e6);

let site;
before(async () => { site = await serve(fileURLToPath(new URL("../dist/", import.meta.url))); });
after(() => site.close());

class ExpectedWalk {
  visits = [];
  at = -1;
  constructor(most) { this.most = most; }
  get here() { return this.visits[this.at]; }
  get wall() {
    if (ROW.indexOf(this.here) < 1) return -1;
    for (let at = this.at - 1; at >= 0 && ROW.includes(this.visits[at]); at--) if (this.visits[at] === "/") return at;
    return -1;
  }
  visit(address) {
    this.visits = [...this.visits.slice(0, this.at + 1), address].slice(-this.most);
    this.at = this.visits.length - 1;
  }
  next() { this.visit(ROW[ROW.indexOf(this.here) + 1]); }
  prev() { const to = ROW[ROW.indexOf(this.here) - 1]; if (to === "/") this.at = this.wall; else this.visit(to); }
}

const look = (page) => page.evaluate(() => {
  const isThere = (query) => Boolean(document.querySelector(query)?.checkVisibility({ visibilityProperty: true }));
  return { address: location.pathname, at: navigation.currentEntry.index, path: isThere("body > .page-header > .path"), strips: isThere(".ways"), header: isThere("body > .page-header > .who") };
});
const shows = (address, at, isWalk) => ({ address, at, path: isWalk, strips: isWalk, header: !isWalk });

async function open(engine, options = {}) {
  const browser = await playwright[engine].launch();
  const context = await browser.newContext({ viewport: { width: 1512, height: 860 }, reducedMotion: "reduce", ...options });
  return { browser, context, page: await context.newPage() };
}
async function arrive(page, address, at) {
  await page.waitForFunction(([address, at]) => location.pathname === address && navigation.currentEntry?.index === at && document.readyState !== "loading", [address, at], { timeout: 15_000 });
}

for (const engine of ENGINES) {
  test(`${engine}: after each step of a random walk a page shows the path, or the header of the site (seed ${SEED})`, async () => {
    const { browser, page } = await open(engine);
    let state = SEED;
    const random = (below) => { state = (state * 1103515245 + 12345) % 2147483648; return Math.floor((state / 2147483648) * below); };
    const walk = new ExpectedWalk(MOST_VISITS[engine]);
    const type = (address) => { walk.visit(address); return () => page.goto(site.origin + address); };
    try {
      await type("/")();
      for (let step = 0; step < STEPS; step++) {
        const place = ROW.indexOf(walk.here), isWalk = walk.wall >= 0;
        const ways = [
          ["an address", () => { const others = ["/", "/resume/", ...ROW].filter((address) => address !== walk.here); return type(others[random(others.length)]); }],
          walk.at > 0 && ["back", () => { walk.at--; return () => page.goBack(); }],
          walk.at < walk.visits.length - 1 && ["forward", () => { walk.at++; return () => page.goForward(); }],
          place > 0 && ["reload", () => () => page.reload()],
          ...(place === 0 ? [1, 2, 3].map(() => ["a tile", () => { const company = brands[random(brands.length)]; walk.visit(`/${company}/`); return () => page.click(`#${company} > a`, { position: { x: 12, y: 12 } }); }]) : []),
          isWalk && ["Escape", () => { walk.at = walk.wall; return () => page.keyboard.press("Escape"); }],
          ...(isWalk && place < ROW.length - 1 ? [1, 2, 3].map(() => ["next", () => { walk.next(); return () => page.keyboard.press("ArrowRight"); }]) : []),
          isWalk && ["prev", () => { walk.prev(); return () => page.keyboard.press("ArrowLeft"); }],
          place > 0 && !isWalk && ["keys that do nothing", () => async () => { for (const key of ["Escape", "ArrowRight", "ArrowLeft"]) await page.keyboard.press(key); await page.waitForTimeout(150); }],
        ].filter(Boolean);
        const [name, plan] = ways[random(ways.length)];
        const go = plan();
        const said = `step ${step}, ${name}, to ${walk.here} at ${walk.at}`;
        await go();
        await arrive(page, walk.here, walk.at).catch(async () => assert.fail(`${said}: stands at ${JSON.stringify(await look(page))}`));
        if (ROW.indexOf(walk.here) > 0) assert.deepEqual(await look(page), shows(walk.here, walk.at, walk.wall >= 0), said);
        if (/next|prev/.test(name)) await page.waitForTimeout(SERIES + 20);
      }
    } finally {
      await browser.close();
    }
  });

  test(`${engine}: who comes from the wall can walk and go back, and who comes by the address gets the header of the site`, async (t) => {
    const { browser, context, page } = await open(engine);
    /* A test that opens the address where it stands gets a second visit with the same key in WebKit. */
    const toWall = async () => { if (new URL(page.url()).pathname !== "/") await page.goto(site.origin); };
    const fromWall = async (company) => { await toWall(); await page.click(`#${company} > a`, { position: { x: 12, y: 12 } }); await arrive(page, `/${company}/`, await page.evaluate(() => navigation.currentEntry.index)); };
    const index = () => page.evaluate(() => navigation.currentEntry.index);
    const [first, second] = [`/${brands[0]}/`, `/${brands[1]}/`];
    try {
      await t.test("an address with a section", async () => {
        await page.goto(`${site.origin}/hgtv/#mvp`);
        assert.deepEqual(await look(page), shows("/hgtv/", 0, false));
      });
      await t.test("a link from the resume", async () => {
        await page.goto(`${site.origin}/resume/`);
        await page.locator(`a[href="${first}"], a[href$="${first}"]`).first().click();
        await arrive(page, first, 2);
        assert.deepEqual(await look(page), shows(first, 2, false));
      });
      await t.test("a new tab", async () => {
        await toWall();
        const [tab] = await Promise.all([context.waitForEvent("page"), page.click(`#${brands[0]} > a`, { modifiers: ["ControlOrMeta"], position: { x: 12, y: 12 } })]);
        await arrive(tab, first, 0);
        assert.deepEqual(await look(tab), shows(first, 0, false));
        await tab.close();
      });
      await t.test("the open form on the wall is passed over on the way back", async () => {
        await toWall();
        const wall = await index();
        await page.locator(".yours textarea").click();
        await page.waitForURL("**/#your-idea");
        await page.goto(site.origin + first);
        await page.keyboard.press("Escape");
        await arrive(page, "/", wall);
        assert.equal(await page.evaluate(() => location.hash), "");
      });
      await t.test("five presses in one second and then Escape, and Forward leads to the companies again", async () => {
        await fromWall(brands[0]);
        const wall = await index() - 1;
        for (let press = 0; press < 5; press++) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(150); }
        await page.waitForTimeout(1500);   // a press in the moment between two pages can be lost
        const { address, path } = await look(page);
        assert.ok(ROW.indexOf(address) > 1 && path, `stands at ${address}`);
        await page.keyboard.press("Escape");
        await arrive(page, "/", wall);
        await page.goForward();
        await arrive(page, first, wall + 1);
        assert.deepEqual(await look(page), shows(first, wall + 1, true));
      });
      await t.test("the link to the small things leads to them, and not back", async () => {
        await fromWall(brands[1]);
        const at = await index();
        const link = page.getByRole("link", { name: "Labs", exact: true });
        const { pathname, hash } = new URL(await link.evaluate(({ href }) => href));
        await link.click();
        await arrive(page, pathname, at + 1);
        assert.equal(await page.evaluate(() => location.hash), hash);
      });
      await t.test("Escape three times", async () => {
        await fromWall(brands[2]);
        const wall = await index() - 1;
        await page.keyboard.press("Escape");
        for (let press = 0; press < 2; press++) await page.keyboard.press("Escape").catch(() => {});
        await arrive(page, "/", wall);
        await page.waitForTimeout(600);
        assert.deepEqual([await page.evaluate(() => location.pathname), await index()], ["/", wall]);
      });
      await t.test("Escape three times while the browser says that the way back failed", async () => {
        await fromWall(brands[2]);
        await page.evaluate(() => {
          window.asked = 0;
          navigation.traverseTo = () => {
            window.asked++;
            const failed = Promise.reject(new DOMException("", "AbortError"));
            return { committed: failed, finished: failed };
          };
        });
        for (let press = 0; press < 3; press++) await page.keyboard.press("Escape");
        assert.equal(await page.evaluate(() => window.asked), 1);
      });
      await t.test("Escape while the next page is slow", async () => {
        await fromWall(brands[0]);
        const wall = await index() - 1;
        await context.route(`**${second}`, async (route) => { await new Promise((done) => setTimeout(done, 1500)); await route.continue().catch(() => {}); });
        await page.keyboard.press("ArrowRight");
        await page.waitForTimeout(200);
        await page.keyboard.press("Escape");
        await arrive(page, "/", wall);
        await page.waitForTimeout(1600);
        assert.equal(await page.evaluate(() => location.pathname), "/");
        await context.unroute(`**${second}`);
      });
      await t.test("a browser without the Navigation API, and one without scripts", async () => {
        const old = await browser.newPage();
        await old.addInitScript(() => Object.defineProperty(window, "navigation", { value: undefined }));
        await old.goto(site.origin);
        await old.click(`#${brands[0]} > a`, { position: { x: 12, y: 12 } });
        await old.waitForURL(site.origin + first);
        const plain = await browser.newPage({ javaScriptEnabled: false });
        await plain.goto(site.origin + first);
        for (const tab of [old, plain]) assert.deepEqual(await Promise.all(["body > .page-header > .path", ".ways", "body > .page-header > .who"].map((part) => tab.locator(part).isVisible())), [false, false, true]);
        await old.close();
        await plain.close();
      });
    } finally {
      await browser.close();
    }
  });

  test(`${engine}: Escape lands the tile of the company that somebody leaves, and it stays there`, async () => {
    const { browser, page } = await open(engine, { reducedMotion: "no-preference" });
    try {
      await page.addInitScript(() => addEventListener("onpagereveal" in window ? "pagereveal" : "pageshow", () => {
        if (location.pathname !== "/") return;
        window.tops = [];
        const look = () => { const tile = document.querySelector(".tile.landed") ?? document.activeElement.closest?.(".tile"); if (tile) tops.push([tile.id, tile.getBoundingClientRect().top]); requestAnimationFrame(look); };
        requestAnimationFrame(look);
      }));
      for (const width of [412, 1512]) for (const steps of [0, 2, brands.length - 1]) {
        await page.setViewportSize({ width, height: 860 });
        if (new URL(page.url()).pathname !== "/") await page.goto(site.origin);
        await page.click(`#${brands[0]} > a`, { position: { x: 12, y: 12 } });
        await page.waitForURL(site.origin + ROW[1]);
        for (let step = 0; step < steps; step++) { await page.waitForTimeout(700); await page.keyboard.press("ArrowRight"); await page.waitForURL(site.origin + ROW[2 + step]); }
        await page.waitForTimeout(700);
        await page.keyboard.press("Escape");
        await page.waitForURL(`${site.origin}/`);
        await page.waitForTimeout(1500);
        const { tops, share, focus } = await page.evaluate((company) => {
          const { top, bottom, height } = document.getElementById(company).getBoundingClientRect();
          return { tops, share: (Math.min(bottom, innerHeight) - Math.max(top, 0)) / height, focus: document.activeElement.closest(".tile")?.id };
        }, brands[steps]);
        const said = `${width} px, after ${steps + 1} companies`, places = tops.map(([, top]) => top);
        assert.deepEqual([...new Set(tops.map(([id]) => id)), focus], [brands[steps], brands[steps]], said);
        assert.ok(Math.max(...places) - Math.min(...places) <= 1, `${said}: the tile moves by ${Math.max(...places) - Math.min(...places)} px`);
        assert.ok(share >= 0.5, `${said}: ${share} of the tile is in view`);
      }
    } finally {
      await browser.close();
    }
  });
}
