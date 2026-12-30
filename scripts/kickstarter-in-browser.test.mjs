import assert from "node:assert/strict";
import { test } from "node:test";
import { home, inBrowser, tabKey } from "./in-browser.mjs";

const ADDRESS = "/kickstarter/";
const focusedIn = (page, window) => page.locator(window).evaluate((host) => {
  const node = host.shadowRoot.activeElement;
  if (!node) return "";
  const name = node.ariaLabel || node.labels?.[0]?.textContent || node.textContent;
  return `${node.role || node.getAttribute("role") || node.localName}: ${name.trim().replace(/\s+/g, " ")}`;
});
async function open(page, window) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    if (Element.prototype.ariaNotify) Element.prototype.ariaNotify = function (words) { this.textContent = words; };
  });
  await page.goto(home + ADDRESS);
  await page.locator(window).scrollIntoViewIfNeeded();
  await page.waitForSelector(`${window}[data-ready]`);
}

test("the bar of the shipping form keeps its height when the form is longer than its window", async () => {
  await inBrowser("chromium", [ADDRESS], async (page) => {
    await page.setViewportSize({ width: 412, height: 900 });
    await open(page, ".countries-window");
    const [bar, photo] = await page.locator(".countries-window .bar").evaluate((bar) => [bar.offsetHeight, bar.querySelector("img").offsetHeight]);
    assert.ok(bar >= photo + 16, `the bar is ${bar}px high and its photo ${photo}px`);
  });
});

for (const engine of ["chromium", "webkit", "firefox"]) {
  test(`${engine}: countries are chosen and removed by keys, and each step is said`, async () => {
    await inBrowser(engine, [ADDRESS], async (page) => {
      const window = ".countries-window";
      await open(page, window);
      const { keyboard } = page;
      const part = (role, name, more) => page.locator(window).getByRole(role, { name, ...more });
      const field = part("combobox", "Countries in this zone");
      const chips = () => page.locator(`${window} .chips li > span`).allTextContents();
      const says = (words) => page.locator(`${window} .say-it`).filter({ hasText: words }).waitFor({ state: "attached", timeout: 3000 });
      const before = await chips();

      await field.focus();
      for (const [typed, country] of [["por", "Portugal"], ["cote", "Côte d’Ivoire"], ["turk", "Türkiye"]]) {
        await keyboard.type(typed);
        assert.equal(await field.getAttribute("aria-expanded"), "true");
        const active = await field.getAttribute("aria-activedescendant");
        assert.equal(await page.locator(`${window} [id="${active}"]`).getAttribute("data-value"), country);
        await keyboard.press("Enter");
        assert.equal(await field.inputValue(), "");
        assert.equal((await chips()).at(-1), country);
        await says(new RegExp(`^${country} added, \\d+ countries chosen$`));
        assert.equal(await part("option", country).getAttribute("aria-selected"), "true");
        assert.ok(await part("option", country).evaluate((row) => {
          const [one, list] = [row, row.parentNode].map((node) => node.getBoundingClientRect());
          return one.top >= list.top - 1 && one.bottom <= list.bottom + 1;
        }), `${country} left the list's sight`);
      }
      assert.equal((await chips()).length, before.length + 3);
      assert.equal(await part("listbox", "Countries in this zone").getAttribute("aria-multiselectable"), "true");

      await keyboard.type("trinidad & (,");
      assert.equal(await page.locator(`${window} .none`).isVisible(), true, "signs stop the search");
      await field.fill("");
      await keyboard.type("zzz");
      assert.match(await page.locator(`${window} .none`).textContent(), /“zzz”/);
      await keyboard.press("Escape");
      assert.equal(await field.getAttribute("aria-expanded"), "false");
      assert.equal(await field.inputValue(), "zzz");
      await keyboard.press("Escape");
      assert.equal(await field.inputValue(), "");

      await keyboard.press("Backspace");
      assert.equal(await focusedIn(page, window), "button: Remove Türkiye");
      await keyboard.press("ArrowLeft");
      assert.equal(await focusedIn(page, window), "button: Remove Côte d’Ivoire");
      await keyboard.press("Delete");
      assert.equal(await focusedIn(page, window), "button: Remove Türkiye");
      assert.deepEqual(await chips(), [...before, "Portugal", "Türkiye"]);

      await field.focus();
      await keyboard.type("Icel");
      await keyboard.press("Enter");
      await says("Iceland: Already in zone 1");
      assert.ok(!(await chips()).includes("Iceland"), "a country of another zone was added");
      await keyboard.press(tabKey(engine));
      assert.equal(await field.getAttribute("aria-expanded"), "false");
    });
  });

  test(`${engine}: a zone without a country is refused at the field, and a right one is saved`, async () => {
    await inBrowser(engine, [ADDRESS], async (page) => {
      const window = ".countries-window";
      await open(page, window);
      const inside = page.locator(window);
      const field = inside.getByRole("combobox");
      while (await inside.locator(".chips button").count()) await inside.locator(".chips button").first().press("Delete");
      await inside.getByRole("button", { name: "Save zone" }).click();
      assert.equal(await field.getAttribute("aria-invalid"), "true");
      assert.equal(await field.evaluate((node) => node.getRootNode().activeElement === node), true);
      const about = (await field.getAttribute("aria-describedby")).split(" ")[0];
      assert.match(await inside.locator(`[id="${about}"]`).textContent(), /at least one country/);

      await page.keyboard.type("jap");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Escape");
      await inside.getByRole("button", { name: "Save zone" }).click();
      await inside.getByText("Zone 3 saved with 1 country").first().waitFor();
      assert.match(await inside.getByRole("listitem").filter({ hasText: "Zone 3" }).textContent(), /Japan/);
    });
  });

  test(`${engine}: each control of the reward form changes the card beside it`, async () => {
    await inBrowser(engine, [ADDRESS], async (page) => {
      const window = ".family-window";
      await open(page, window);
      const inside = page.locator(window);
      const part = (role, name) => inside.getByRole(role, { name, exact: true });
      const card = () => inside.locator(".card").innerText();
      const picture = () => inside.locator(".card img").getAttribute("alt");
      const changes = async (what, act, words) => {
        await act();
        assert.match(await card(), words, what);
      };
      await changes("name", () => part("textbox", "Reward name").fill("Tumble in walnut"), /Tumble in walnut/);
      await changes("amount", () => part("textbox", "Pledge amount").fill("1250"), /\$1,250/);
      await part("radio", "Two Tumbles side by side").press("Space");
      assert.equal(await picture(), "Two Tumbles side by side");
      await changes("month", () => part("combobox", "Estimated delivery").selectOption("Dec 2026"), /Dec 2026/);
      await changes("one more", () => part("button", "One more").press("Enter"), /13 left of 151/);
      await changes("no limit", () => part("switch", "Limit the quantity").press("Space"), /138 backers/);
      assert.equal(await part("spinbutton", "Quantity").isDisabled(), true);
      await changes("shipping", () => part("radio", "Only in the United States").press("Space"), /United States/);
      await changes("item", () => part("checkbox", "Printable plans").press("Space"), /Printable plans/);
      const label = inside.locator(".card figcaption");
      assert.equal(await label.textContent(), "Early bird");
      await inside.getByRole("checkbox", { name: /^Early bird/ }).press("Space");
      assert.equal(await label.textContent(), "");
      await part("button", "More actions").press("Enter");
      await page.keyboard.press("Tab");
      await inside.getByText("Undo changes").press("Enter");
      await changes("undo", async () => {}, /12 left of 150/);
      assert.equal(await focusedIn(page, window), "button: More actions");
    });
  });

  test(`${engine}: a wrong amount is named at the field, and a right one is saved`, async () => {
    await inBrowser(engine, [ADDRESS], async (page) => {
      const window = ".family-window";
      await open(page, window);
      const inside = page.locator(window);
      const amount = inside.getByRole("textbox", { name: "Pledge amount" });
      await amount.fill("0");
      await inside.getByRole("button", { name: "Save reward" }).click();
      assert.equal(await amount.getAttribute("aria-invalid"), "true");
      assert.equal(await focusedIn(page, window), "textbox: Pledge amount".replace("textbox", await amount.evaluate((node) => node.role || node.localName)));
      assert.match(await inside.locator(`[id="${await amount.getAttribute("aria-describedby")}"]`).textContent(), /whole amount from \$1/);
      await amount.fill("48");
      await inside.getByRole("button", { name: "Save reward" }).click();
      await inside.locator(".toast[data-open]").waitFor();
      await inside.locator(".say-it").filter({ hasText: "Reward saved" }).waitFor({ state: "attached" });
    });
  });

  test(`${engine}: text of 200 percent fits the window, and dark changes every control`, async () => {
    await inBrowser(engine, [ADDRESS], async (page) => {
      const window = ".family-window";
      await open(page, window);
      const inside = page.locator(window);
      const looks = () => inside.locator(".m").evaluateAll((all) => all.map((one) => getComputedStyle(one).color));
      const before = await looks();
      const size = inside.getByRole("slider", { name: "Text size" });
      const height = () => inside.locator("#name").evaluate((node) => node.offsetHeight);
      const small = await height();
      await size.focus();
      for (let presses = 0; presses < 10; presses++) await page.keyboard.press("ArrowRight");
      assert.equal(await size.getAttribute("aria-valuetext"), "200 percent");
      assert.ok((await height()) > small * 1.3);
      for (const width of [1512, 1151, 412]) {
        await page.setViewportSize({ width, height: 900 });
        const wide = await inside.locator(".scroll").evaluate((node) => node.scrollWidth - node.clientWidth);
        assert.ok(wide <= 1, `${width}: ${wide} px too wide`);
      }
      await inside.getByRole("switch", { name: "Dark", exact: true }).press("Space");
      await page.waitForTimeout(700);
      const after = await looks();
      assert.deepEqual(after.filter((color, one) => color === before[one]), []);
    });
  });
}
