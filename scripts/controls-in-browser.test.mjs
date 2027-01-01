import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import { home, stayHome } from "./in-browser.mjs";

const valueOf = (page, name) => page.evaluate((one) => getComputedStyle(document.documentElement).getPropertyValue(one), name);
const isOpen = (page) => page.evaluate(() => Boolean(document.querySelector("#site-controls:popover-open")));
async function open(page) {
  await page.locator(".controls-sign").focus();
  await page.keyboard.press("Enter");
  await page.waitForSelector("#site-controls:popover-open");
}

for (const engine of ["chromium", "webkit", "firefox"]) test(`${engine}: the keys open the controls, change the paper on every page, and put it back`, async () => {
  const browser = await playwright[engine].launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1151, height: 1063 } });
    await stayHome(context);
    const page = await context.newPage(), asked = [], faults = [];
    page.on("request", (request) => asked.push(new URL(request.url()).pathname));
    page.on("pageerror", (error) => faults.push(error.message));
    await page.goto(`${home}/`);
    assert.equal(await page.locator("#site-controls").count(), 0, "the panel stands in the page before somebody asks for it");
    assert.ok(!asked.includes("/look.js"), "the page asks for the script of the controls by itself");
    const extras = () => asked.filter((one) => /\/(?:laid|linen|tooth|cotton|flecks|fine|pressed|graze)\./.test(one));
    assert.deepEqual(extras(), [], "a grain or the bumps load before somebody chooses them");

    const first = await valueOf(page, "--thejase-paper-grain");
    await open(page);
    const choice = page.locator('#site-controls [name="--thejase-paper-grain"]:checked');
    await choice.focus();
    await page.keyboard.press("ArrowRight");
    const chosen = await valueOf(page, "--thejase-paper-grain");
    assert.notEqual(chosen, first);
    await page.waitForFunction(() => performance.getEntriesByType("resource").some(({ name }) => name.includes("/linen.")));
    assert.deepEqual(extras().map((one) => one.match(/(\w+)\.[^/]*$/)[1]), ["linen"], "only the chosen grain loads");
    assert.match(await page.locator("#site-controls .property").textContent(), /^--thejase-paper-grain: /);
    assert.ok(await isOpen(page));

    await page.keyboard.press("Escape");
    assert.equal(await isOpen(page), false);
    assert.equal(await page.evaluate(() => document.activeElement.className), "controls-sign", "the focus goes back to the sign");

    await page.goto(`${home}/labs/`);
    assert.equal(await valueOf(page, "--thejase-paper-grain"), chosen, "the choice stays on the next page");
    await open(page);
    await page.locator("#site-controls [data-back]").focus();
    await page.keyboard.press("Enter");
    assert.equal(await valueOf(page, "--thejase-paper-grain"), first);
    assert.equal(await page.locator("#site-controls .property").textContent(), "--thejase-color-background: #f7e3ca", "the line explains what is on now");
    const tops = [];
    for (const group of await page.locator("#site-controls summary").all()) { await group.click(); tops.push((await page.locator("#site-controls").boundingBox()).y); }
    assert.equal(new Set(tops).size, 1, `the names of the groups move: ${tops}`);
    await page.mouse.click(5, 300);
    assert.equal(await isOpen(page), false, "a press outside closes it");

    await page.goto(`${home}/?look=light-lowest:30,z-open:9,light-size:9999`);
    await page.waitForFunction(() => document.querySelector("#look"));
    assert.equal((await valueOf(page, "--thejase-light-lowest")).trim(), "30deg");
    assert.equal((await valueOf(page, "--thejase-z-open")).trim(), "20", "a link changes only what has a control");
    assert.equal(new URL(page.url()).search, "");
    assert.deepEqual(faults, []);
  } finally { await browser.close(); }
});

test("a choice from before a setting got its name of today still holds", async () => {
  const browser = await playwright.chromium.launch();
  try {
    const context = await browser.newContext();
    await stayHome(context);
    const page = await context.newPage();
    await page.addInitScript(() => sessionStorage.setItem("look", ":root:root{--thejase-parallax-reach:1.7;--thejase-foiled-shine:0.3}"));
    await page.goto(`${home}/`);
    await page.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue("--thejase-stack-reach").trim() === "1.7", null, { timeout: 10_000 });
    assert.equal(parseFloat(await valueOf(page, "--thejase-finish-shine")), 0.3);
  } finally { await browser.close(); }
});

test("a wish of the system wins over a choice", async () => {
  const browser = await playwright.chromium.launch();
  try {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    await stayHome(context);
    const page = await context.newPage();
    await page.goto(`${home}/?look=duration-slow:3000`);
    await page.waitForFunction(() => document.querySelector("#look"));
    assert.equal(parseFloat(await valueOf(page, "--thejase-duration-slow")), 0);
    await open(page);
    await page.locator("#site-controls summary", { hasText: "Pages" }).click();
    assert.ok(await page.locator('#site-controls [open] [data-when="calm"]').isVisible(), "the panel says why the choice does nothing");
  } finally { await browser.close(); }
});

test("a paper of one's own warns and does not stop", async () => {
  const browser = await playwright.chromium.launch();
  try {
    const context = await browser.newContext();
    await stayHome(context);
    const page = await context.newPage();
    await page.goto(`${home}/`);
    await open(page);
    await page.locator('#site-controls [value="own"]').focus();
    await page.keyboard.press("Space");
    await page.locator('#site-controls [data-mix="light"]').fill("0.3");
    assert.match(await page.locator("#site-controls .warns").textContent(), /hard to read/);
    assert.match(await valueOf(page, "--thejase-color-background"), /^#[23][0-9a-f]{5}$/);
    await page.emulateMedia({ forcedColors: "active" });
    await page.keyboard.press("Escape");
    await open(page);
    assert.equal(await page.locator('#site-controls [data-mix="light"]').inputValue(), "0.3", "the sliders stand at the chosen color, also when the system replaces it");
  } finally { await browser.close(); }
});

for (const [width, height] of [[320, 568], [360, 740], [412, 915], [1151, 1063]]) test(`no control of the open panel is cut at ${width} px`, async () => {
  const browser = await playwright.chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width, height } });
    await stayHome(context);
    const page = await context.newPage();
    await page.goto(`${home}/`);
    await open(page);
    await page.locator('#site-controls [value="own"]').check();
    for (const group of await page.locator("#site-controls summary").all()) {
      if (!(await group.evaluate((one) => one.parentElement.open))) await group.click();
      const list = page.locator("#site-controls [open] .controls");
      const broken = await list.evaluate((one) => [...one.querySelectorAll(".range input:not([data-mix])")].flatMap((range) => {
        const label = range.closest(".range").querySelector("label"), first = range.value;
        const at = (value) => { range.value = value; range.dispatchEvent(new Event("input", { bubbles: true })); return label.offsetHeight; };
        const line = parseFloat(getComputedStyle(label).lineHeight), wide = JSON.parse(range.dataset.stands).map(([most]) => most).filter((value) => at(value) > line * 1.5);
        at(first);
        return wide.map((value) => `${label.textContent} at ${value}`);
      }));
      assert.deepEqual(broken, [], "the label of a slider stays on one line at every value");
      const steps = await list.evaluate((one) => Math.ceil((one.scrollHeight - one.clientHeight) / 50));
      for (let at = 0; at <= steps; at++) {
        await list.evaluate((one, to) => one.scrollTo({ top: to, behavior: "instant" }), at * 50);
        await page.waitForTimeout(50);
        const cut = await page.evaluate(() => {
          const panel = document.querySelector("#site-controls"), box = panel.getBoundingClientRect(), list = panel.querySelector("[open] .controls").getBoundingClientRect();
          const parts = [...panel.querySelectorAll("[open] .controls :is(label, .label, input[type=range], output, .rests), summary, .acts button, .about, .property")].filter((one) => one.checkVisibility());
          return parts.filter((one) => {
            const { top, bottom, left, right } = one.getBoundingClientRect(), within = one.closest(".controls") ? list : box;
            const isSeen = bottom > within.top + 1 && top < within.bottom - 1;
            return left < box.left - 1 || right > box.right + 1 || one.scrollWidth > one.clientWidth + 1 && one.matches("output, summary") || isSeen && (top < within.top - 1 || bottom > within.bottom + 1);
          }).map((one) => one.textContent.trim().slice(0, 40) || one.id).concat([...panel.querySelectorAll("summary, [open] .controls, .acts button:not(:last-child)")].filter((one) => { const a = one.getBoundingClientRect(), z = panel.querySelector(".acts > :last-child").getBoundingClientRect(); return a.right > z.left + 1 && a.left < z.right - 1 && a.bottom > z.top + 1 && a.top < z.bottom - 1; }).map((one) => `${one.textContent.trim().slice(0, 20)} lies under the button that closes`), box.top < 0 || box.bottom > innerHeight ? ["the panel itself"] : []);
        });
        assert.deepEqual(cut, [], `${await group.textContent()}, scrolled ${at * 50} px`);
      }
    }
  } finally { await browser.close(); }
});
