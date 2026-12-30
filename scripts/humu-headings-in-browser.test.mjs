import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import playwright from "playwright";
import { serve } from "./serve.mjs";

const axe = readFileSync(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const DIST = fileURLToPath(new URL("../dist/", import.meta.url));

/** The level of the last heading: each section inside another one adds 1, `base` starts again at 0, and the heading adds 1. */
const levelIn = (code) => {
  const bases = [];
  let level;
  for (const [tag, isBase] of code.matchAll(/<\/?(?:Section|Heading)( base)?>/g)) {
    if (tag === "</Section>") bases.pop();
    else if (tag.startsWith("<Section")) bases.push(isBase || !bases.length ? 0 : bases.at(-1) + 1);
    else if (tag === "<Heading>") level = bases.at(-1) + 1;
  }
  return `h${level}`;
};

const look = (piece) => piece.evaluate(({ shadowRoot }) => {
  const one = (selector) => shadowRoot.querySelector(selector);
  const box = (selector) => one(selector).getBoundingClientRect().toJSON();
  return {
    code: [...one("pre").querySelectorAll(".outer, .component")].filter((part) => part.checkVisibility({ visibilityProperty: true })).map((part) => part.innerText).join(""),
    levels: [...shadowRoot.querySelectorAll(".mine")].map((level) => level.innerText),
    says: one("[role=status]").innerText,
    page: box(".page"), numbers: box(".stats"), card: box(".goals"),
    isPanelSeen: getComputedStyle(one(".engagement")).opacity === "1",
    isQuiet: getComputedStyle(one(".page"), "::before").opacity === "1",
  };
});

for (const engine of ["chromium", "webkit", "firefox"])
  for (const javaScriptEnabled of [true, false])
    test(`${engine}, ${javaScriptEnabled ? "with" : "without"} JavaScript: the component on the Humu page has the level that its code gives it`, async (t) => {
      const site = await serve(DIST);
      const browser = await playwright[engine].launch();
      t.after(async () => { await browser.close(); await site.close(); });
      for (const width of [412, 1512]) {
        const page = await browser.newPage({ viewport: { width, height: 900 }, javaScriptEnabled, reducedMotion: "reduce" });
        await page.goto(`${site.origin}/humu/`);
        const piece = page.locator(".section-headings");
        const choose = async (name) => {
          await piece.getByRole("radio", { name }).focus();
          await page.keyboard.press("Space");
          const now = await look(piece);
          assert.deepEqual(now.levels, [levelIn(now.code), levelIn(now.code)], name);
          assert.match(now.says, new RegExp(`is an ${levelIn(now.code)}\\.$`), name);
          return now;
        };

        const alone = await choose("On its own");
        assert.equal(alone.levels[0], "h1");
        assert.equal(alone.isPanelSeen, false);

        const inside = await choose("Inside Engagement");
        assert.equal(inside.levels[0], "h2");
        assert.ok(inside.isPanelSeen && !inside.isQuiet);
        assert.ok(inside.card.top >= inside.numbers.bottom, "the section covers the numbers of its page");
        assert.ok(Math.abs(inside.card.width - inside.page.width) < 1, "the section is not as wide as its page");

        const dialog = await choose("As a dialog");
        assert.equal(dialog.levels[0], "h1");
        assert.match(dialog.code, /<Section base>/);
        assert.ok(dialog.isPanelSeen && dialog.isQuiet);
        assert.ok(dialog.card.top < dialog.numbers.bottom && dialog.card.width < dialog.page.width, "the dialog does not lie over its page");
        await page.close();
      }
    });

test("axe finds no fault in the three states on the Humu page", async (t) => {
  const site = await serve(DIST);
  const browser = await playwright.chromium.launch();
  t.after(async () => { await browser.close(); await site.close(); });
  for (const width of [412, 1512]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    await page.goto(`${site.origin}/humu/`);
    await page.evaluate(axe);
    for (const name of ["On its own", "Inside Engagement", "As a dialog"]) {
      await page.locator(".section-headings").getByRole("radio", { name }).check({ force: true });
      assert.deepEqual(await page.evaluate(async () => (await globalThis.axe.run()).violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`)), [], `${name} at ${width}`);
    }
    await page.close();
  }
});
