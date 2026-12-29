import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import axe from "axe-core";
import playwright from "playwright";
import { serve } from "./serve.mjs";

let site;
before(async () => { site = await serve(fileURLToPath(new URL("../dist/", import.meta.url))); });
after(() => site.close());

const linesOf = (page) => page.evaluate(() => {
  const list = [...document.querySelectorAll(".lcars-lines")].find((one) => one.checkVisibility());
  return [...list.children].map((line) => `${line.querySelector("[type=checkbox]").checked ? "x" : "-"} ${line.querySelector("[type=text]").value}`);
});
const leftOf = (page) => page.locator(".lcars-panel label b").allTextContents();
const at = (page) => page.evaluate(() => {
  const { type, value, ariaLabel, textContent } = document.activeElement;
  return type === "text" ? value : (ariaLabel ?? textContent);
});
const open = async (context) => {
  const page = await context.newPage();
  await page.goto(`${site.origin}/labs/lcars/`);
  await page.locator(".lcars-panel [type=text]").nth(4).waitFor({ state: "attached" });
  return page;
};

for (const engine of ["chromium", "webkit", "firefox"]) {
  test(`${engine}: the LCARS panel is a list`, async (t) => {
    const browser = await playwright[engine].launch();
    t.after(() => browser.close());
    const context = await browser.newContext({ viewport: { width: 1512, height: 900 }, reducedMotion: "reduce" });

    await t.test("by keyboard alone", async () => {
      const page = await open(context);
      const press = async (...keys) => { for (const key of keys) await page.keyboard.press(key); };
      await page.locator(".lcars-lines:visible [type=checkbox]").nth(1).focus();
      await press("Space");
      assert.deepEqual(await linesOf(page), ["x Coffee", "x Find the keys", "- Find them again", "- "]);
      assert.deepEqual(await leftOf(page), ["01", "03", "03"]);

      await page.locator(".lcars-lines:visible [type=text]").nth(2).focus();
      await press("ArrowDown");
      await page.keyboard.type("Bread");
      await press("Enter");
      await page.keyboard.type("Milk");
      assert.deepEqual((await linesOf(page)).slice(2), ["- Find them again", "- Bread", "- Milk", "- "]);
      assert.deepEqual(await leftOf(page), ["03", "03", "03"]);

      await press("ArrowUp", "ArrowRight", ..."Bread".split("").map(() => "Backspace"), "Backspace");
      assert.deepEqual((await linesOf(page)).slice(2), ["- Find them again", "- Milk", "- "]);
      assert.equal(await at(page), "Find them again");
      await page.locator(".lcars-panel button", { hasText: "Undo" }).focus();
      await press("Enter");
      assert.deepEqual((await linesOf(page)).slice(2), ["- Find them again", "- Bread", "- Milk", "- "]);
      assert.equal(await at(page), "Bread");

      await press("ArrowLeft", "ArrowLeft", "ArrowLeft", "Enter");
      assert.deepEqual((await linesOf(page)).slice(3), ["- Br", "- ead", "- Milk", "- "]);
      await press("Backspace");
      assert.deepEqual((await linesOf(page)).slice(3), ["- Bread", "- Milk", "- "]);

      await page.getByRole("button", { name: "Delete Milk" }).focus();
      await press("Enter", "Control+z");
      assert.deepEqual((await linesOf(page)).slice(3), ["- Bread", "- Milk", "- "]);
      assert.equal(await at(page), "Milk");
      await page.close();
    });

    await t.test("with a pointer, and the lists stay in the tab", async () => {
      const page = await open(context);
      const line = (number) => page.locator(".lcars-lines:visible li").nth(number);
      await line(1).hover();
      await line(1).getByRole("button", { name: "Delete Find the keys" }).click();
      assert.deepEqual(await linesOf(page), ["x Coffee", "- Find them again", "- "]);
      assert.equal(await at(page), "Find them again");
      await page.getByRole("button", { name: "Undo" }).click();
      assert.deepEqual(await linesOf(page), ["x Coffee", "- Find the keys", "- Find them again", "- "]);

      for (const number of [1, 2]) await line(number).locator("[type=checkbox]").click();
      assert.equal(await page.inputValue(".lcars-title"), "Routine 048");
      await line(2).locator("[type=checkbox]").click();
      await line(2).locator("[type=checkbox]").click();
      assert.equal(await page.inputValue(".lcars-title"), "Routine 048");

      await page.goto(`${site.origin}/labs/knob/`);
      await page.goto(`${site.origin}/labs/lcars/`);
      await page.locator(".lcars-panel [type=text]").nth(4).waitFor({ state: "attached" });
      assert.deepEqual(await linesOf(page), ["x Coffee", "x Find the keys", "x Find them again", "- "]);
      assert.equal(await page.inputValue(".lcars-title"), "Routine 048");
      const other = await open(context);
      assert.deepEqual((await linesOf(other))[1], "- Find the keys");
      await other.close();
      await page.close();
    });

    await t.test("no text is lost at the edges", async () => {
      const page = await open(context);
      const press = async (...keys) => { for (const key of keys) await page.keyboard.press(key); };
      const line = (number) => page.locator(".lcars-lines:visible li").nth(number);
      await line(0).locator("[type=text]").focus();
      for (let step = 0; step < 6; step++) await press("ArrowLeft");
      await press("Enter");
      await page.keyboard.type("Wake up");
      assert.deepEqual((await linesOf(page)).slice(0, 2), ["- Wake up", "x Coffee"]);

      await line(2).locator("[type=text]").click();
      for (let step = 0; step < 13; step++) await press("ArrowRight");
      await press("Enter");
      await line(4).getByRole("button").dispatchEvent("click");
      await press("ArrowUp");
      await page.getByRole("button", { name: "Undo" }).click();
      assert.deepEqual(await linesOf(page), ["- Wake up", "x Coffee", "- Find the keys", "- Find them again", "- "]);

      await line(2).hover();
      await line(2).getByRole("button").click();
      await page.locator(".lcars-panel label").nth(1).click();
      await press("Control+z");
      assert.equal(await page.getByRole("button", { name: "Undo" }).count(), 0);
      assert.deepEqual(await linesOf(page), ["- Soup", "- A short walk", "- Call back", "- "]);
      await page.close();
    });

    await t.test("damaged memory is no memory", async () => {
      const own = await browser.newContext({ viewport: { width: 1512, height: 900 }, reducedMotion: "reduce" });
      const page = await open(own);
      for (const memory of ["{}", "5", "{", '{"lists":[[],[],[]]}']) {
        await page.evaluate((memory) => sessionStorage.setItem("lcars-panel", memory), memory);
        await page.reload();
        await page.locator(".lcars-panel [type=text]").nth(4).waitFor({ state: "attached" });
        assert.deepEqual(await linesOf(page), ["x Coffee", "- Find the keys", "- Find them again", "- "], memory);
      }
      await own.close();
    });

    await t.test("a finger does not press a Del that it cannot see", async () => {
      const own = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true });
      const page = await open(own);
      const { x, y, width, height } = await page.locator(".lcars-lines:visible li").nth(1).boundingBox();
      await page.touchscreen.tap(x + width - 8, y + height / 2);
      assert.equal((await linesOf(page)).length, 4);
      await own.close();
    });

    await t.test("a screen reader hears each line, its state and the number left", async () => {
      const page = await open(context);
      const tree = await page.locator(".lcars-panel").ariaSnapshot();
      for (const part of ['textbox "Title"', 'radio "Morning 02 left" [checked]', 'radio "Noon 03 left"', 'list "Morning"', 'checkbox "Coffee" [checked]', 'checkbox "Find the keys"', 'button "Delete Find the keys"']) assert.ok(tree.includes(part), `${part} is not in\n${tree}`);
      await page.evaluate(axe.source);
      const { violations } = await page.evaluate(() => axe.run(".lcars-panel"));
      assert.deepEqual(violations.flatMap(({ id, nodes }) => nodes.map(({ target }) => `${id}: ${target}`)), []);
      await page.close();
    });

    await t.test("without JavaScript the lines stand there and can be done", async () => {
      const still = await browser.newContext({ viewport: { width: 1512, height: 900 }, javaScriptEnabled: false });
      const page = await still.newPage();
      await page.goto(`${site.origin}/labs/lcars/`);
      const boxes = page.locator(".lcars-lines:visible [type=checkbox]");
      assert.equal(await boxes.count(), 3);
      await boxes.nth(1).click();
      assert.ok(await boxes.nth(1).isChecked());
      assert.ok(!(await page.locator(".lcars-panel label small").first().isVisible()));
      await still.close();
    });
  });
}
