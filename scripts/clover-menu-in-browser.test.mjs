import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { chromium, firefox, webkit } from "playwright";
import { header } from "../src/exhibits/clover-health/shared/site-header/header.js";

const read = (file) => readFileSync(new URL(`../src/exhibits/clover-health/shared/site-header/${file}`, import.meta.url), "utf8");
const font = readFileSync(new URL("../src/exhibits/clover-health/shared/hanken-grotesk.woff2", import.meta.url), "base64");
const page = `<!doctype html><title>Clover</title><style>@font-face{font-family:"Old Clover";src:url(data:font/woff2;base64,${font});font-weight:100 900} body{margin:0;height:3000px} .window{height:600px;margin:20px}</style>
<div class="window"><div class="old-site"><template shadowrootmode="open">
<style>:host{display:block;height:100%;overflow:hidden;container:site/size}${read("header.css")}</style>${header("plans")}<main>Plans</main>
</template></div></div>
<script type="module">${read("start.js").replace("export const", "const")}
const host = document.querySelector(".old-site");
window.pressed = [];
host.shadowRoot.addEventListener("click", ({ target }) => window.pressed.push(target.closest("[data-page]")?.dataset.page));
startHeader(host.shadowRoot);</script>`;

for (const engine of [chromium, webkit, firefox])
  describe(engine.name(), () => {
    let browser;
    before(async () => (browser = await engine.launch()));
    after(() => browser.close());

    const open = async (width, options) => {
      const context = await browser.newContext({ viewport: { width, height: 700 }, reducedMotion: "reduce", ...options });
      const tab = await context.newPage();
      const asked = [];
      await tab.route("**/*", (route) => {
        const url = route.request().url();
        if (url === "http://clover.test/") return route.fulfill({ contentType: "text/html", body: page });
        asked.push(url);
        return route.abort();
      });
      await tab.goto("http://clover.test/");
      await tab.evaluate(() => document.fonts.ready);
      const group = (words) => tab.locator("details.group", { has: tab.locator("summary", { hasText: words }) });
      return { tab, asked, group, menu: tab.getByLabel("Toggle navigation"), stop: () => context.close() };
    };

    test("a mouse opens one menu at a time, and leaving closes it", async () => {
      const { tab, group, stop } = await open(1400);
      await group("Members").locator("summary").hover();
      await tab.getByText("Mail Order Rx").waitFor();
      await group("About Us").locator("summary").hover();
      await tab.getByText("Our Story").waitFor();
      assert.equal(await tab.getByText("Mail Order Rx").isVisible(), false);
      await tab.mouse.move(600, 650);
      await tab.getByText("Our Story").waitFor({ state: "hidden" });
      await stop();
    });

    test("the keyboard opens a menu, walks through it and closes it", async () => {
      const { tab, group, stop } = await open(1400);
      const members = group("Members");
      await members.locator("summary").focus();
      await tab.keyboard.press("Enter");
      await tab.keyboard.press("ArrowDown");
      await tab.keyboard.press("ArrowDown");
      assert.equal(await tab.evaluate(() => document.querySelector(".old-site").shadowRoot.activeElement.textContent), "Formulary");
      await tab.keyboard.press("Escape");
      assert.equal(await members.getAttribute("open"), null);
      assert.equal(await tab.evaluate(() => document.querySelector(".old-site").shadowRoot.activeElement.textContent), "Members");
      await stop();
    });

    test("a press beside the languages closes them", async () => {
      const { tab, stop } = await open(1400);
      await tab.locator(".languages summary").click();
      await tab.getByTitle("Change language to: Spanish").click();
      assert.equal(await tab.getByTitle("Change language to: Spanish").isVisible(), true);
      await tab.mouse.click(600, 650);
      assert.equal(await tab.getByTitle("Change language to: Spanish").isVisible(), false);
      await stop();
    });

    test("a finger opens the menu of a phone inside the window, and the page still scrolls", async () => {
      const { tab, group, menu, stop } = await open(412, engine === firefox ? {} : { hasTouch: true });
      const press = (part) => (engine === firefox ? part.click() : part.tap());
      await press(menu);
      await press(group("Members").locator("summary"));
      const frame = await tab.locator(".old-site").boundingBox();
      const nav = await tab.locator(".menu > nav").boundingBox();
      assert.ok(nav.x >= frame.x && nav.x + nav.width <= frame.x + frame.width && nav.y + nav.height <= frame.y + frame.height, "the menu stays in the window");
      await tab.getByText("For Brokers").scrollIntoViewIfNeeded();
      await tab.evaluate(() => scrollTo(0, 400));
      assert.equal(await tab.evaluate(() => scrollY), 400);
      await tab.evaluate(() => scrollTo(0, 0));
      await press(tab.locator("[data-page='formulary']"));
      assert.deepEqual((await tab.evaluate(() => window.pressed)).filter(Boolean), ["formulary"]);
      assert.equal(await tab.getByText("For Brokers").isVisible(), false);
      await stop();
    });

    test("no link leaves the page, and none can start a call", async () => {
      for (const width of [1400, 412]) {
        const { tab, asked, menu, stop } = await open(width);
        assert.equal(await tab.locator("a:not([href^='#'])").count(), 0);
        if (width === 412) await menu.click();
        await tab.locator(".call:visible").click();
        await tab.getByText("For Providers").click();
        assert.equal(tab.url(), "http://clover.test/");
        assert.deepEqual(asked.filter((url) => !url.endsWith("/favicon.ico")), []);
        await stop();
      }
    });

    test("no width makes the window scroll sideways or cuts a control", async () => {
      const { tab, stop } = await open(400);
      for (let width = 320; width <= 1920; width += 40) {
        await tab.setViewportSize({ width: width + 40, height: 700 });
        const faults = await tab.evaluate(() => {
          const host = document.querySelector(".old-site");
          const { left, right } = host.getBoundingClientRect();
          const bar = host.shadowRoot.querySelector(".site-header");
          const cut = [...bar.querySelectorAll("a, summary")].filter((part) => part.checkVisibility({ contentVisibilityAuto: true })).filter((part) => {
            const box = part.getBoundingClientRect();
            return box.width && (box.left < left || box.right > right || part.scrollWidth > part.clientWidth + 1);
          });
          return [...cut.map((part) => part.textContent.trim()), ...(host.scrollWidth > host.clientWidth ? ["sideways"] : []), ...(bar.offsetHeight === 81 ? [] : [`${bar.offsetHeight} px high`])];
        });
        assert.deepEqual(faults, [], `at ${width} px`);
      }
      await stop();
    });
  });
