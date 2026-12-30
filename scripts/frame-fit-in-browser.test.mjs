import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import { WIDTHS, sweep } from "./frame-fit.mjs";
import { home } from "./in-browser.mjs";

const MANY_PAGES = 250;

/** One line for each thing, with all the widths where it is cut. */
const linesOf = (found) => Object.entries(Object.groupBy(found, ({ exhibit, name }) => `${exhibit}: ${name}`))
  .map(([thing, all]) => `${thing} ${all[0].how}, at ${[...new Set(all.map(({ width }) => width))].join(", ")} px${all[0].screen ? `, on ${all[0].screen}` : ""}`);

test(`no page of an exhibit is cut from the side or ends too early, from ${WIDTHS[0]} to ${WIDTHS.at(-1)} px`, async (t) => {
  const browser = await playwright.chromium.launch();
  t.after(() => browser.close());
  const { found, sizes } = await sweep(browser);
  assert.ok(sizes.pages >= MANY_PAGES, `it looked at only ${sizes.pages} pages`);
  assert.deepEqual(linesOf(found), []);
});

const TEASER = { name: "Adam's Guide to Knoxville", exact: true };
const WAYS = { mouse: (link) => link.click(), keyboard: async (link) => { await link.focus(); await link.press("Enter"); } };

for (const width of [1151, 900, 412])
  test(`the guide opens at its top left, by mouse and by keyboard, at ${width} px`, async (t) => {
    const browser = await playwright.chromium.launch();
    t.after(() => browser.close());
    for (const [way, press] of Object.entries(WAYS)) {
      const page = await browser.newPage({ viewport: { width, height: 1063 }, reducedMotion: "reduce" });
      await page.goto(`${home}/travel-channel/#map/north-america`);
      await page.waitForFunction(() => document.querySelector("#map [data-ready]")?.pages);
      const map = page.locator(".travel-channel-map"), view = map.locator(".view");
      await press(map.getByRole("link", TEASER));
      await map.getByRole("heading", { name: "Episode: Knoxville" }).waitFor();
      assert.deepEqual(await view.evaluate(({ scrollLeft, scrollTop }) => [scrollLeft, scrollTop]), [0, 0], way);
      const [words, room] = await Promise.all([map.getByRole("heading", { name: "Episode: Knoxville" }).boundingBox(), view.boundingBox()]);
      assert.ok(words.x >= room.x && words.y >= room.y, `${way}: the heading is in view`);
      await page.close();
    }
  });
