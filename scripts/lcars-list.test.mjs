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
const leftOf = (page) => page.locator(".lcars-panel label b").allTextContents().then((all) => all.map((number) => number.slice(1)));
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

      await page.getByRole("button", { name: "Del Milk" }).focus();
      await press("Enter", "Control+z");
      assert.deepEqual((await linesOf(page)).slice(3), ["- Bread", "- Milk", "- "]);
      assert.equal(await at(page), "Milk");
      await page.close();
    });

    await t.test("with a pointer, and the lists stay in the tab", async () => {
      const page = await open(context);
      const line = (number) => page.locator(".lcars-lines:visible li").nth(number);
      await line(1).hover();
      await line(1).getByRole("button", { name: "Del Find the keys" }).click();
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
      assert.ok(await page.getByRole("button", { name: "Undo" }).isDisabled());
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

    await t.test("a finger finds Del, which is dark but there, and Undo brings the line back", async () => {
      const own = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true });
      const page = await open(own);
      const { x, y, width, height } = await page.locator(".lcars-lines:visible li").nth(1).boundingBox();
      await page.touchscreen.tap(x + width - 8, y + height / 2);
      assert.deepEqual(await linesOf(page), ["x Coffee", "- Find them again", "- "]);
      await page.getByRole("button", { name: "Undo" }).tap();
      assert.equal((await linesOf(page)).length, 4);
      await own.close();
    });

    await t.test("each button keeps its place: it is dark while it rests, and turns on without a move", async () => {
      const own = await browser.newContext({ viewport: { width: 1151, height: 800 } });
      const page = await open(own);
      const lines = page.locator(".lcars-lines:visible li");
      const look = () => page.locator(".lcars-lines:visible button, .lcars-panel fieldset > button").evaluateAll((all) => all.map((button) => {
        const { x, y, width, height } = button.getBoundingClientRect(), pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d");
        pen.fillStyle = getComputedStyle(button).backgroundColor;
        pen.fillRect(0, 0, 1, 1);
        return { place: [x, y, width, height].map(Math.round).join(), isOn: pen.getImageData(0, 0, 1, 1).data[2] > 200, isSeen: button.checkVisibility({ opacityProperty: true, visibilityProperty: true }) };
      }));
      const places = async () => (await look()).map(({ place }) => place);
      const on = async () => (await look()).map(({ isOn }) => Number(isOn)).join("");
      const before = await places();
      assert.ok((await look()).every(({ isSeen }) => isSeen));
      assert.equal(await on(), "00000");
      await lines.nth(1).hover();
      assert.equal(await on(), "01000");
      await lines.nth(3).hover();
      assert.equal(await on(), "00000", "the empty line has nothing to delete");
      await lines.nth(2).locator("[type=text]").focus();
      assert.equal(await on(), "00100");
      assert.deepEqual(await places(), before);
      await lines.nth(2).getByRole("button").focus();
      await page.keyboard.press("Enter");
      assert.match(await on(), /1$/, "Undo does not turn on");
      await own.close();
    });

    await t.test("a screen reader hears each line, its state and the number left", async () => {
      const page = await open(context);
      const tree = await page.locator(".lcars-panel").ariaSnapshot();
      for (const part of ['textbox "Title"', 'radio "Morning, 2 left" [checked]', 'radio "Noon, 3 left"', 'list "Morning"', 'checkbox "Coffee" [checked]', 'checkbox "Find the keys"', 'button "Del Find the keys"']) assert.ok(tree.includes(part), `${part} is not in\n${tree}`);
      await page.evaluate(axe.source);
      const { violations } = await page.evaluate(() => axe.run(".lcars-panel"));
      const faults = violations.flatMap(({ id, nodes }) => nodes.map(({ target }) => [id, String(target)]));
      assert.deepEqual(faults, []);
      await page.emulateMedia({ contrast: "more" });
      const dark = await page.evaluate(() => axe.run(".lcars-panel", { runOnly: ["color-contrast"] }));
      assert.deepEqual(dark.violations.flatMap(({ nodes }) => nodes.map(({ target }) => String(target))), [], "with more contrast each button is clear at rest");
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

const light = ([r, g, b]) => [r, g, b].map((part) => part / 255).map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4)).reduce((sum, part, i) => sum + part * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (one, other) => { const [high, low] = [light(one), light(other)].sort((a, b) => b - a); return (high + 0.05) / (low + 0.05); };
const colors = (page) => page.evaluate(() => {
  const pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const over = (color, ground) => { for (const fill of [ground, color]) { pen.fillStyle = fill; pen.fillRect(0, 0, 1, 1); } return [...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)]; };
  const panel = document.querySelector(".lcars-panel"), of = (selector, pseudo) => getComputedStyle(panel.querySelector(selector), pseudo);
  const ground = getComputedStyle(panel).backgroundColor, line = panel.querySelector(".lcars-lines li [type=text]");
  line.focus();
  return {
    ground: over(ground, "#fff"),
    words: { title: over(of(".lcars-title").color, ground), empty: over(of(".lcars-title", "::placeholder").color, ground), done: over(of("li:has(:checked) [type=text]").color, ground), line: over(of("li:not(:has(:checked)) [type=text]").color, ground) },
    onBars: [...panel.querySelectorAll("label.lcars-label")].map((label) => [over(getComputedStyle(label).color, "#fff"), over(getComputedStyle(label).backgroundColor, "#fff")]),
    boxes: { box: over(of("li:not(:has(:checked)) [type=checkbox]", "::before").borderTopColor, ground), typing: over(getComputedStyle(line).backgroundImage.match(/rgb[^)]*\)/)?.[0] ?? "#0000", ground) },
  };
});

for (const address of ["/labs/", "/labs/lcars/"])
  test(`${address}: the LCARS panel is black, and its words and boxes can be read on it`, async (t) => {
    const browser = await playwright.chromium.launch();
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 1151, height: 800 } });
    await page.goto(site.origin + address);
    await page.locator(".lcars-panel li").first().waitFor();
    const { ground, words, onBars, boxes } = await colors(page);
    assert.deepEqual(ground, [0, 0, 0]);
    assert.equal(await page.locator(".lcars-panel button").first().evaluate((button) => /^(?:rgba\(0, 0, 0, 0\)|transparent)$/.test(getComputedStyle(button).backgroundColor)), false, "a button that rests cannot be seen");
    assert.deepEqual(await page.locator(".lcars-panel label").allInnerTexts(), ["MORN-02", "NOON-03", "NITE-03"]);
    const ends = await page.locator(".lcars-panel label b").evaluateAll((all) => all.map((number) => number.getBoundingClientRect()).map(({ left, right }) => [Math.round(left), Math.round(right)].join()));
    assert.equal(new Set(ends).size, 1, `the numbers do not stand below each other: ${ends.join(" ")}`);
    const isLit = () => page.locator(".lcars-panel label").first().evaluate((label) => getComputedStyle(label).backgroundColor !== "rgba(0, 0, 0, 0)");
    for (const [name, color] of Object.entries(words)) assert.ok(contrast(color, ground) >= 4.5, `${name}: ${contrast(color, ground).toFixed(1)}`);
    for (const [ink, bar] of onBars) assert.ok(contrast(ink, bar) >= 4.5, `a bar: ${contrast(ink, bar).toFixed(1)}`);
    for (const [name, color] of Object.entries(boxes)) assert.ok(contrast(color, ground) >= 3, `${name}: ${contrast(color, ground).toFixed(1)}`);
    assert.ok(await isLit());
    for (const box of await page.locator(".lcars-lines:visible [type=checkbox]:not(:checked, :disabled)").all().then((all) => all.reverse())) await box.press("Space");
    assert.ok(!(await isLit()), "a block with nothing left stays lit");
    const [ink, block] = await page.locator(".lcars-panel label").evaluateAll(([done]) => [getComputedStyle(done).color, getComputedStyle(done.closest(".lcars-panel")).backgroundColor].map((color) => color.match(/\d+/g).slice(0, 3).map(Number)));
    assert.ok(contrast(ink, block) >= 4.5, `a finished block: ${contrast(ink, block).toFixed(1)}`);
    await page.emulateMedia({ media: "print" });
    const printed = await colors(page);
    assert.deepEqual(printed.ground, [255, 255, 255]);
    for (const [name, color] of Object.entries(printed.words)) assert.ok(contrast(color, printed.ground) >= 4.5, `${name} on paper`);
  });
