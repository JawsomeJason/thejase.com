import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import playwright from "playwright";
import { serve } from "./serve.mjs";

const { companies } = JSON.parse(readFileSync(new URL("../src/content/deck.json", import.meta.url), "utf8"));
const COMPANY = new RegExp(`\\b(?:${Object.values(companies).map(({ name }) => name.replace(" ", "[ -]?")).join("|")})\\b`, "i");
const SIZES = [{ width: 412, height: 860 }, { width: 1512, height: 830 }];

let site;
before(async () => { site = await serve(fileURLToPath(new URL("../dist/", import.meta.url))); });
after(() => site.close());

const middleOf = async (page, selector) => {
  const { x, y, width, height } = await page.locator(selector).boundingBox();
  return { x: x + width / 2, y: y + height / 2, reach: width / 3 };
};
const press = async (page, selector, key) => {
  await page.locator(selector).focus();
  await page.keyboard.press(key);
};

const USES = {
  async knob(page) {
    await press(page, ".dial input", "ArrowRight");
    assert.equal(await page.inputValue(".dial input"), "330");
    const { x, y, reach } = await middleOf(page, ".dial-knob");
    await page.mouse.move(x, y - reach);
    await page.mouse.down();
    await page.mouse.move(x + reach * 0.7, y - reach * 0.7, { steps: 4 });
    await page.mouse.move(x + reach, y, { steps: 4 });
    await page.mouse.up();
    assert.equal(await page.inputValue(".dial input"), "60");
  },
  async bump(page) {
    const top = () => page.locator(".bump summary span").evaluate((word) => word.getBoundingClientRect().top);
    const before = await top();
    await press(page, ".bump summary", "Enter");
    await page.waitForTimeout(800);
    assert.ok(before - (await top()) > 20, "the word is not knocked away");
  },
  async corner(page) {
    const cut = () => page.locator(".corner").evaluate((card) => parseFloat(getComputedStyle(card).getPropertyValue("--corner-width")));
    const before = await cut();
    await page.fill(".corner input", "Back by noon");
    await page.waitForTimeout(500);
    assert.ok((await cut()) > before + 20, "the card makes no room");
  },
  async lcars(page) {
    const name = () => page.locator(".lcars-title").evaluate((input) => input.getBoundingClientRect().width);
    const before = await name();
    await page.fill(".lcars-title", "Ada");
    assert.ok((await name()) < before - 20, "the bar does not take the room");
    await page.locator(".lcars label").nth(1).click({ position: { x: 5, y: 5 } });
    await page.locator(".lcars-lines:visible [type=text]").last().fill("Bread");
    assert.equal(await page.locator(".lcars label b").nth(1).textContent(), "04");
    await press(page, ".lcars [type=radio]:checked", "ArrowDown");
    assert.deepEqual(await page.locator(".lcars ul").evaluateAll((lists) => lists.map((list) => list.checkVisibility())), [false, false, true]);
  },
  async "pull-menu"(page) {
    const { x, y } = await middleOf(page, ".pull");
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 40, y - 22, { steps: 5 });
    await page.waitForSelector(".pull-choices:popover-open");
    await page.waitForTimeout(700);
    const right = await middleOf(page, ".pull-choices [value=right]");
    await page.mouse.move(right.x, right.y, { steps: 5 });
    await page.mouse.up();
    assert.equal(await page.locator(".pull").evaluate((button) => button.style.getPropertyValue("--_turn")), "45deg");
    await press(page, ".pull", "Enter");
    await page.waitForSelector(".pull-choices:popover-open");
    await page.waitForSelector(".pull-choices:focus");
    await page.keyboard.press("Escape");
    assert.ok(await page.evaluate(() => document.activeElement.matches(".pull")), "the focus does not come back");
  },
  async frame(page) {
    await page.evaluate(() => { document.body.style.minBlockSize = "3000px"; });
    const at = await page.evaluate(() => {
      scrollTo(0, document.querySelector(".stay-frame").getBoundingClientRect().top + scrollY + 60);
      return document.querySelector(".stay-tab").getBoundingClientRect().top;
    });
    assert.equal(Math.round(at), 16, "the frame does not stay");
  },
  async foil(page) {
    const light = async () => Number(await page.locator(".foil-card").evaluate((card) => card.style.getPropertyValue("--_x")));
    for (let i = 0; i < 4; i++) await press(page, ".foil-card", "ArrowRight");
    await page.waitForTimeout(700);
    assert.ok((await light()) > 0.8, "the light does not move");
  },
  async "film-player"(page) {
    await press(page, ".film-play", "Enter");
    await page.waitForFunction(() => document.querySelector(".small-film video").currentTime > 0.2, undefined, { timeout: 8000 });
    assert.ok(await page.evaluate(() => document.activeElement.matches(".film-play") && !document.querySelector(".small-film.is-cover")), "the button does not keep the focus");
  },
  async "button-color"(page) {
    const says = () => page.locator(".tint output").textContent();
    assert.match(await says(), /^White text, contrast 4\.6:1$/);
    const { x, y } = await middleOf(page, ".tint input");
    await page.mouse.move(x, y);
    const { width } = await page.locator(".tint input").boundingBox();
    await page.mouse.click(x - width / 3, y);
    assert.match(await says(), /^Black text/);
    await press(page, ".tint input", "End");
    assert.match(await says(), /^White text/);
    const weak = await page.locator(".tint input").evaluate((input) => {
      const [text, output] = [getComputedStyle(input.previousElementSibling), input.nextElementSibling];
      return Array.from({ length: 360 }, (_, hue) => {
        input.value = hue;
        input.dispatchEvent(new Event("input"));
        const isWhite = text.color === "rgb(255, 255, 255)";
        return output.textContent.startsWith(isWhite ? "White" : "Black") && parseFloat(output.textContent.split(" ").at(-1)) >= 4.5 ? "" : `${hue}: ${text.color}, ${output.textContent}`;
      }).filter(Boolean);
    });
    assert.deepEqual(weak, [], "a color with text that is hard to read");
  },
  async "offline-chat"(page) {
    await press(page, ".chat-plug", "Space");
    await page.fill(".chat textarea >> nth=0", "One");
    await page.keyboard.press("Enter");
    assert.match(await page.textContent(".chat-log >> nth=0"), /OneWaiting$/);
    await press(page, ".chat-plug", "Space");
    await page.waitForFunction(() => [...document.querySelectorAll(".chat-log")].every((log) => log.textContent.endsWith("One")));
  },
  async strip(page, engine) {
    const edge = () => page.locator(".next-strip > span").evaluate((strip) => strip.getBoundingClientRect().left);
    const before = await edge();
    await page.locator(".next-strip").focus();
    const tab = engine === "webkit" ? "Alt+Tab" : "Tab";
    await page.keyboard.press(`Shift+${tab}`);
    await page.keyboard.press(tab);
    await page.waitForTimeout(400);
    assert.ok(before - (await edge()) > 60, "the strip does not open");
  },
};

async function handedOut(context, slug) {
  const page = await context.newPage();
  await page.addInitScript(() => { navigator.clipboard.writeText = async (text) => { globalThis.copied = text; }; });
  await page.goto(`${site.origin}/labs/${slug}/`);
  await page.click("[data-copied]");
  const copied = await page.evaluate(() => globalThis.copied);
  const posted = context.waitForEvent("request", (request) => request.url().startsWith("https://codepen.io/"));
  await page.click("form[action^='https://codepen.io'] button");
  const pen = JSON.parse(new URLSearchParams((await posted).postData()).get("data"));
  await page.close();
  return { copied, pen };
}

for (const engine of ["chromium", "webkit", "firefox"])
  for (const slug of Object.keys(USES))
    test(`${engine}: ${slug} works alone, as it is copied and as a pen`, async () => {
      const browser = await playwright[engine].launch();
      try {
        const context = await browser.newContext();
        await context.route("https://codepen.io/**", (route) => route.abort());
        const { copied, pen } = await handedOut(context, slug);
        for (const text of [copied, pen.html, pen.css, pen.js].filter(Boolean)) {
          assert.match(text.split("\n")[0], new RegExp(`thejase\\.com/labs/${slug}/ MIT`));
          assert.doesNotMatch(text, /--thejase|\/_astro\//);
          assert.doesNotMatch(text.replace(/base64,[\w+/=]+/g, ""), COMPANY);
        }
        const alone = {
          copied: `<!doctype html><html lang="en"><title>Empty page</title><body>${copied}`,
          pen: `<!doctype html><html lang="en"><title>Pen</title><style>${pen.css}</style><body>${pen.html}<script>${pen.js}</script>`,
        };
        for (const [kind, html] of Object.entries(alone))
          for (const viewport of SIZES) {
            const page = await browser.newPage({ viewport });
            const wrong = [];
            page.on("pageerror", ({ message }) => wrong.push(message));
            page.on("console", (message) => message.type() === "error" && wrong.push(message.text()));
            page.on("request", (request) => /^https?:/.test(request.url()) && wrong.push(`asks ${request.url()}`));
            await page.setContent(html);
            await page.waitForTimeout(200);
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${kind} at ${viewport.width} is wider than the window`);
            await USES[slug](page, engine);
            assert.deepEqual(wrong, [], `${kind} at ${viewport.width}`);
            await page.close();
          }
      } finally {
        await browser.close();
      }
    });

test("a page shows its thing once, and a hand that comes has it", async () => {
  const browser = await playwright.chromium.launch();
  try {
    const page = await browser.newPage({ viewport: SIZES[1] });
    await page.goto(`${site.origin}/labs/strip/`);
    await page.waitForSelector(".next-strip.is-open");
    await page.waitForTimeout(400);
    const { left, width } = await page.locator(".next-strip > span").evaluate((strip) => ({ left: strip.getBoundingClientRect().left - strip.closest(".window").getBoundingClientRect().right, width: strip.offsetWidth }));
    assert.equal(Math.round(left), -width, "the strip does not open by itself");

    await page.goto(`${site.origin}/labs/film-player/`);
    await page.waitForFunction(() => document.querySelector(".small-film video").currentTime > 0.1);
    await page.click(".film-play");
    await page.waitForTimeout(300);
    assert.ok(await page.evaluate(() => document.querySelector(".small-film video").paused && !document.querySelector(".is-cover")), "a press on Pause does not pause");

    await page.goto(`${site.origin}/labs/offline-chat/`);
    await page.waitForSelector(".chat-plug[aria-checked=false]");
    await page.hover(".chat-log");
    await page.mouse.wheel(0, 10);
    await page.waitForSelector(".chat-plug[aria-checked=true]");
    await page.setViewportSize(SIZES[0]);
    const gap = await page.evaluate(() => document.querySelectorAll(".chat")[1].getBoundingClientRect().top - document.querySelector(".chat-line").getBoundingClientRect().bottom);
    assert.equal(Math.round(gap), 0, "the socket does not touch its window");
    await page.setViewportSize(SIZES[1]);
  } finally {
    await browser.close();
  }
});
