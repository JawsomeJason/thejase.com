import assert from "node:assert/strict";
import { test } from "node:test";
import { eachExhibit } from "./hotspots.mjs";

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
          const isAlive = at.matches("a[href], button, input, select, textarea, summary, video, [contenteditable], [role=link], [role=button], [role=treeitem], [role=grid], [role=option], [role=tab]") && !at.matches(":disabled, [aria-disabled=true]") && !at.closest("[inert]");
          const { overflowX, overflowY } = getComputedStyle(at), scrolls = /auto|scroll/.test(overflowX + overflowY);
          return isAlive || scrolls ? "" : `Tab stops at <${at.localName}> ${at.textContent.trim().slice(0, 30)}`;
        });
        if (stop === "end") break;
        if (stop) wrong.push(stop);
      }
      return wrong.map((what) => `${name}: ${what}`);
    }), []);
  });
