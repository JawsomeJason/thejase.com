import assert from "node:assert/strict";
import { test } from "node:test";
import { ENGINES, LAPTOP, NOTCH, eachExhibit, turnTheWheel } from "./scroll.mjs";

for (const engine of ENGINES)
  for (const reducedMotion of ["reduce", "no-preference"])
    test(`${engine}: the wheel over an exhibit moves the page, ${reducedMotion === "reduce" ? "at rest" : "while its story plays"}`, async () => {
      assert.deepEqual(await eachExhibit(engine, { ...LAPTOP, reducedMotion }, async (page, { x, y }) => {
        const was = await page.evaluate(() => window.scrollOffsets());
        await page.mouse.move(x, y);
        await turnTheWheel(page, 3);
        const is = await page.evaluate(() => window.scrollOffsets());
        return is.page - was.page < NOTCH ? `the page moved ${Math.round(is.page - was.page)}px` : "";
      }), []);
    });
