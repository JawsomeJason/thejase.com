import assert from "node:assert/strict";
import { test } from "node:test";
import { PAGES, brands, home, inBrowser } from "./in-browser.mjs";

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

test("at every moment between two pages one of them is there at full strength, so the white ground never flashes through", async () => {
  const moves = await inBrowser("chromium", ["/"], async (page) => {
    await page.addInitScript(() => addEventListener("pagereveal", async ({ viewTransition }) => {
      if (!viewTransition) return;
      await viewTransition.ready;
      const parts = document.getAnimations().filter(({ effect }) => effect.pseudoElement?.startsWith("::view-transition"));
      const strengthOf = (which) => Number(getComputedStyle(document.documentElement, `::view-transition-${which}(root)`).opacity);
      for (const part of parts) part.pause();
      const seen = [];
      for (let at = 0; at <= 600; at += 20) {
        for (const part of parts) part.currentTime = at;
        seen.push({ at, old: strengthOf("old"), new: strengthOf("new") });
      }
      window.move = { types: [...viewTransition.types], seen };
      viewTransition.skipTransition();
    }));
    const moves = [];
    const go = async (press) => {
      await page.evaluate(() => { delete window.move; });
      await press();
      moves.push(await page.waitForFunction(() => window.move).then((move) => move.jsonValue()));
    };
    await page.goto(home);
    await go(() => page.click(`.tile[data-brand="${brands[0]}"] > a`));
    await go(() => page.keyboard.press("ArrowRight"));
    await go(() => page.keyboard.press("ArrowLeft"));
    await go(() => page.click("[data-wall]"));
    return moves;
  }).then(([moves]) => moves);
  assert.deepEqual(moves.map(({ types }) => types.find((type) => /^(open|close|_way)$/.test(type))), ["open", "_way", "_way", "close"]);
  for (const { types, seen } of moves) {
    assert.deepEqual(seen.filter((moment) => Math.max(moment.old, moment.new) < 1), [], `${types}: both pages are half clear`);
    assert.deepEqual(seen[0], { at: 0, old: 1, new: 0 }, `${types}: the move does not begin with the page somebody leaves`);
  }
});

test("the color of the company and the edge of the picture go with the move, to the wall and from it", async () => {
  const [moves] = await inBrowser("chromium", ["/"], async (page) => {
    await page.addInitScript(() => addEventListener("pagereveal", async ({ viewTransition }) => {
      if (!viewTransition) return;
      await viewTransition.ready;
      const shape = document.getAnimations().find(({ animationName }) => animationName === "tile-work-shape").effect.getKeyframes();
      const topOf = ({ clipPath }) => Math.min(...clipPath.match(/polygon\((.*)\)/)[1].split(",").map((point) => parseFloat(point.trim().split(" ")[1])));
      const isOpening = viewTransition.types.has("open");
      window.move = { isOpening, ground: getComputedStyle(document.documentElement, "::view-transition-image-pair(tile-color)").backgroundColor, top: topOf(shape.at(isOpening ? 0 : -1)) };
      viewTransition.skipTransition();
    }));
    await page.goto(home);
    const color = await page.locator('.tile[data-brand="brightwheel"]').evaluate((tile) => { const probe = document.body.appendChild(document.createElement("i")); probe.style.color = getComputedStyle(tile).getPropertyValue("--thejase-color-brand"); return getComputedStyle(probe).color; });
    const moves = [];
    for (const press of ['.tile[data-brand="brightwheel"] > a', "[data-wall]"]) {
      await page.click(press);
      moves.push(await page.waitForFunction((count) => window.move?.isOpening === (count === 0) && window.move, moves.length).then((move) => move.jsonValue()));
    }
    return moves.map((move) => ({ ...move, color }));
  });
  for (const { isOpening, ground, color, top } of moves) {
    if (isOpening) assert.notEqual(ground, "rgba(0, 0, 0, 0)");   // it takes the ground of the page there
    else assert.equal(ground, color);
    assert.ok(top > -1, `the picture stands ${-top}px over its frame at the wall`);
  }
});
