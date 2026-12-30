import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import playwright from "playwright";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { runHeadings } from "./headings-code.mjs";
import { serve } from "./serve.mjs";

const { Section, Heading } = runHeadings();
const axe = readFileSync(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const AT_FIRST = "h1 Lake cabin, h2 Getting in, h2 Kitchen, h2 Coffee machine, h3 Cleaning it";
const IN_THE_KITCHEN = "h1 Lake cabin, h2 Getting in, h2 Kitchen, h3 Coffee machine, h4 Cleaning it";

let site;
before(async () => { site = await serve(fileURLToPath(new URL("../dist/", import.meta.url))); });
after(() => site.close());

const asReact = ({ title, inside }) => h(Section, { key: title }, h(Heading, null, title), inside.map(asReact));

async function open(browser, options) {
  const context = await browser.newContext({ viewport: { width: 1512, height: 950 }, ...options });
  const page = await context.newPage();
  const wrong = [];
  page.on("pageerror", ({ message }) => wrong.push(message));
  await page.goto(`${site.origin}/labs/headings/`);
  const frame = page.frameLocator(".page-frame");
  await frame.getByRole("button", { name: "Move Coffee machine" }).waitFor();
  const grip = (title) => frame.getByRole("button", { name: `Move ${title}` });
  const root = frame.locator(".headings");
  return {
    page, wrong, grip, root,
    says: () => frame.locator("[role=status]").textContent(),
    outline: () => root.evaluate((root) => [...root.querySelectorAll("h1, h2, h3, h4, h5, h6")].map((heading) => `${heading.localName} ${heading.textContent}`).join(", ")),
    tree: () => root.evaluate((root) => {
      const read = (section) => ({ title: section.querySelector("h1, h2, h3, h4, h5, h6").textContent, inside: [...section.children].filter(({ localName }) => localName === "section").map(read) });
      return read(root.querySelector("section"));
    }),
    async hold(title) {
      const { x, y, width, height } = await grip(title).boundingBox();
      await page.mouse.move(x + width / 2, y + height / 2);
      await page.mouse.down();
      return { x: x + width / 2, y: y + height / 2, width, height };
    },
  };
}

for (const engine of ["chromium", "webkit", "firefox"])
  test(engine, { concurrency: 3 }, async (t) => {
    const browser = await playwright[engine].launch();
    t.after(() => browser.close());
    await Promise.all([
      t.test("a section stays under the hand, and its headings change before the hand lets go", async () => {
        const { page, wrong, grip, hold, outline, says, tree } = await open(browser);
        const from = await hold("Coffee machine");
        for (let step = 1; step <= 10; step += 1) {
          const [x, y] = [from.x + step * 5, from.y - step];
          await page.mouse.move(x, y);
          const now = await grip("Coffee machine").boundingBox();
          assert.ok(Math.hypot(now.x + now.width / 2 - x, now.y + now.height / 2 - y) <= 1.5, `step ${step} is off the hand`);
        }
        assert.equal(await outline(), IN_THE_KITCHEN);
        await page.mouse.up();
        assert.equal(await outline(), IN_THE_KITCHEN);
        assert.equal(await says(), "Coffee machine is now a level 3 heading, inside Kitchen.");
        const kitchen = await hold("Kitchen");
        await page.mouse.move(kitchen.x, kitchen.y - 90, { steps: 8 });
        await page.mouse.up();
        assert.equal(await outline(), "h1 Lake cabin, h2 Kitchen, h3 Coffee machine, h4 Cleaning it, h2 Getting in");
        const byReact = [...renderToStaticMarkup(asReact(await tree())).matchAll(/<(h\d)>([^<]+)/g)].map(([, tag, title]) => `${tag} ${title}`).join(", ");
        assert.equal(await outline(), byReact, "the React code gives other levels");
        assert.deepEqual(wrong, []);
      }),
      t.test("the arrow keys do the same, and the focus stays", async () => {
        const { page, grip, outline, says } = await open(browser);
        await grip("Coffee machine").focus();
        for (const [key, then] of [
          ["ArrowRight", IN_THE_KITCHEN],
          ["ArrowRight", IN_THE_KITCHEN],
          ["ArrowUp", "h1 Lake cabin, h2 Getting in, h3 Coffee machine, h4 Cleaning it, h2 Kitchen"],
          ["ArrowDown", IN_THE_KITCHEN],
          ["ArrowLeft", AT_FIRST],
          ["Enter", IN_THE_KITCHEN],
          ["Enter", AT_FIRST],
        ]) {
          await page.keyboard.press(key);
          assert.equal(await outline(), then, key);
          assert.ok(await grip("Coffee machine").evaluate((grip) => grip === document.activeElement), `${key} takes the focus away`);
        }
        assert.equal(await says(), "Coffee machine is now a level 2 heading, inside Lake cabin.");
      }),
      t.test("a press needs no drag, and Escape brings a held section back", async () => {
        const { page, grip, hold, outline } = await open(browser);
        await grip("Coffee machine").click();
        assert.equal(await outline(), IN_THE_KITCHEN);
        await grip("Coffee machine").click();
        assert.equal(await outline(), AT_FIRST);
        const from = await hold("Coffee machine");
        await grip("Coffee machine").focus();
        await page.mouse.move(from.x + 40, from.y - 100, { steps: 6 });
        assert.notEqual(await outline(), AT_FIRST);
        await page.keyboard.press("Escape");
        assert.equal(await outline(), AT_FIRST);
        await page.mouse.up();
        assert.equal(await outline(), AT_FIRST);
      }),
      t.test("the press of a screen reader counts one time, and holds nothing", async () => {
        const { page, grip, outline } = await open(browser);
        const pressAsReader = () => grip("Coffee machine").evaluate((grip) => {
          for (const type of ["pointerdown", "pointerup"]) grip.dispatchEvent(new PointerEvent(type, { bubbles: true, isPrimary: true, pointerId: 99, pointerType: "mouse" }));
          grip.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
        });
        await pressAsReader();
        assert.equal(await outline(), IN_THE_KITCHEN);
        await pressAsReader();
        assert.equal(await outline(), AT_FIRST);
        await grip("Coffee machine").press("ArrowRight");
        assert.equal(await outline(), IN_THE_KITCHEN);
      }),
      t.test("with less motion, everything is in its place at once", async () => {
        const { page, grip, root } = await open(browser, { reducedMotion: "reduce" });
        await grip("Coffee machine").focus();
        await page.keyboard.press("ArrowUp");
        await root.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        assert.deepEqual(await root.evaluate((root) => [...root.querySelectorAll(".headings-part, .headings-line")].filter(({ style }) => style.transform || style.scale).length), 0);
      }),
    ]);
  });

test("people copy the React code, and nobody is sent to CodePen", async () => {
  const browser = await playwright.chromium.launch();
  try {
    const { page } = await open(browser);
    const code = await page.locator("main pre").textContent();
    assert.match(code, /^\/\/ .+ https:\/\/thejase\.com\/labs\/headings\/ MIT\n"use client";/);
    assert.ok(code.includes(readFileSync(new URL("../src/small-things/react/headings.tsx", import.meta.url), "utf8").trim()));
    assert.equal(await page.locator("form[action*=codepen]").count(), 0);
  } finally {
    await browser.close();
  }
});

for (const width of [412, 1512])
  test(`${width}: the small page fits its frame, its grips fit a finger, and axe finds no fault`, async () => {
    const browser = await playwright.chromium.launch();
    try {
      const { root, grip } = await open(browser, { viewport: { width, height: 900 } });
      const size = await root.evaluate(() => [document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth]);
      assert.deepEqual(size, [0, 0]);
      const { width: across, height } = await grip("Kitchen").boundingBox();
      assert.ok(Math.min(across, height) >= 24, `${across} x ${height}`);
      const faults = await root.evaluate(async (_, axe) => {
        new Function(axe)();
        return (await globalThis.axe.run()).violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`);
      }, axe);
      assert.deepEqual(faults, []);
    } finally {
      await browser.close();
    }
  });
