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

test("in Chromium the page that goes stays until its pictures are copied, and only when there is a move", async () => {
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
