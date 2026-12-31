import assert from "node:assert/strict";
import { test } from "node:test";
import { home, inBrowser } from "./in-browser.mjs";

const ENGINES = ["chromium", "webkit", "firefox"];

const open = async (page, id) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${home}/clover-health/`);
  await page.locator(`#${id} .frame`).evaluate((frame) => frame.scrollIntoView({ block: "start", behavior: "instant" }));
  await page.waitForSelector(`#${id} [data-ready]`);
  const part = (selector) => page.locator(`#${id} .old-site ${selector}`);
  return { part, shown: () => part(".items > article:visible h2").allInnerTexts() };
};

for (const engine of ENGINES) {
  test(`${engine}: a state and a year show only what applies there`, async () => {
    await inBrowser(engine, ["/"], async (page) => {
      const { part, shown } = await open(page, "documents");
      const press = () => part(".filter:visible form .button").click();
      assert.deepEqual(await shown(), ["Documents for 2019 New Jersey plans"]);

      await part("#plan-documents-state").selectOption("TX");
      assert.deepEqual(await shown(), ["Documents for 2019 New Jersey plans"], "a choice alone changes nothing");
      await press();
      assert.deepEqual(await shown(), ["Documents for 2019 Texas plans"]);
      assert.equal(await part(".filter:visible .found").textContent(), "Documents for 2019 Texas plans");

      await part("#plan-documents-state").selectOption("AZ");
      await part("#plan-documents-year").selectOption("2018");
      await press();
      assert.deepEqual(await shown(), []);
      assert.equal(await part(".message:visible .title").innerText(), "No plan documents.");
      assert.match(await part(".filter:visible .found").textContent(), /^No plan documents\. We don’t have a plan/);

      await part("#plan-documents-state").selectOption("");
      await press();
      assert.equal(await part("#plan-documents-state").evaluate((field) => field.matches(":user-invalid")), true);
      assert.equal(await part(".message:visible .title").innerText(), "No plan documents.");
    });
  });

  test(`${engine}: the navigation changes to the drug list, which starts with nothing chosen, and back`, async () => {
    await inBrowser(engine, ["/"], async (page) => {
      const { part, shown } = await open(page, "documents");
      const go = async (name) => {
        const link = part(`.site-header [data-page="${name}"]`);
        await part(".site-header .menu").evaluate((menu) => (menu.open = true));
        await link.evaluate((item) => (item.closest("details").open = true));
        await link.click();
      };
      await go("formulary");
      assert.equal(await part("h1:visible").innerText(), "Formulary (Pharmacy and Part D)");
      assert.equal(await part("h1:visible").evaluate((title) => title.getRootNode().activeElement === title), true);
      assert.equal(await part('.site-header [aria-current="page"][data-page]').getAttribute("data-page"), "formulary");
      assert.equal(await part(".message:visible .title").innerText(), "No service area has been selected.");
      await part("#formulary-state").selectOption("AZ");
      await part("#formulary-year").selectOption("2018");
      await part("#formulary-year").press("Tab");
      await page.keyboard.press("Enter");
      assert.deepEqual(await shown(), ["Formulary information for 2018 Arizona plans"]);
      await go("plan-documents");
      assert.deepEqual(await shown(), ["Documents for 2019 New Jersey plans"]);
    });
  });

  test(`${engine}: a ZIP code shows the plans of its county in 2019`, async () => {
    await inBrowser(engine, ["/"], async (page) => {
      const { part, shown } = await open(page, "plan-cards");
      const ask = async (zip) => {
        await part("#zip").fill(zip);
        await part("#zip").press("Enter");
      };
      assert.deepEqual(await shown(), ["Choice (PPO)", "Choice Value (PPO)", "Classic (HMO)", "Value (HMO)"]);
      await ask("85701");
      assert.deepEqual(await shown(), ["Choice (PPO)"]);
      await ask("78205");
      assert.deepEqual(await shown(), ["Choice (PPO)", "Classic (HMO)", "Classic Plus (HMO)"]);
      await ask("10001");
      assert.deepEqual(await shown(), []);
      assert.equal(await part(".message:visible .title").innerText(), "We’re not in your county yet.");
      await ask("7302");
      assert.equal(await part("#zip").evaluate((field) => field.validity.patternMismatch), true);
      assert.equal(await part(".message:visible .title").innerText(), "We’re not in your county yet.");
    });
  });

  test(`${engine}: no link or form of the two windows asks for a page`, async () => {
    await inBrowser(engine, ["/"], async (page) => {
      for (const id of ["documents", "plan-cards"]) {
        const { part } = await open(page, id);
        const at = page.url();
        const asked = [];
        page.on("request", (request) => request.isNavigationRequest() && asked.push(request.url()));
        const links = part(".content a:visible");
        assert.ok((await links.count()) > 3);
        for (const link of (await links.all()).slice(0, 6)) await link.click({ force: true });
        assert.equal(await part(".content a[href]").count(), 0);
        await part(".filter:visible form .button").click();
        assert.deepEqual([page.url(), asked], [at, []]);
      }
    });
  });
}
