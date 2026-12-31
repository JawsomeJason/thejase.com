import assert from "node:assert/strict";
import { test } from "node:test";
import { home, inBrowser } from "./in-browser.mjs";

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: the lamp of the table stops for a hand, and with reduced motion nothing goes by itself`, async () => {
    await inBrowser(engine, ["/"], async (page) => {
      const asked = [];
      page.on("request", (request) => { if (new URL(request.url()).origin !== new URL(home).origin && request.url().startsWith("http")) asked.push(request.url()); });
      const goNear = async () => {
        await page.goto(home);
        await page.evaluate(() => scrollTo(0, document.querySelector(".table").getBoundingClientRect().top + scrollY));
        await page.waitForFunction(() => performance.getEntriesByType("resource").some(({ name }) => /\/table\.[\w-]+\.js$/.test(name)));
        await page.waitForTimeout(200);
      };
      await goNear();
      await page.waitForSelector(".table .stop:not([hidden])");
      const { width, height } = await page.locator(".table .stop").boundingBox();
      assert.ok(Math.min(width, height) >= 44, `the pause button is ${width} by ${height} px`);
      await page.locator(".table .stop").focus();
      await page.keyboard.press("Enter");
      assert.ok(await page.evaluate(() => document.activeElement.matches(".thermostat input")), "the pause button took the focus with it");

      for (const come of [goNear, () => page.goto(home)]) {
        await come();
        await page.locator(".table .name a").last().focus();
        await page.waitForTimeout(1500);
        assert.ok(await page.locator(".table .stop").isHidden(), "the lamp went round over a hand");
      }

      await page.emulateMedia({ reducedMotion: "reduce" });
      await goNear();
      await page.waitForTimeout(1500);
      assert.ok(await page.locator(".table .stop").isHidden());
      assert.equal(await page.inputValue(".thermostat input"), "68");
      assert.deepEqual(asked, [], "the table asked another site before a touch");
    });
  });

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: the weather card is full before a touch, and says so when no answer comes`, async () => {
    await inBrowser(engine, ["/", "/labs/", "/labs/weather-card/"], async (page, address) => {
      const asked = [];
      page.on("request", (request) => { if (/weather|nationalmap/.test(new URL(request.url()).host)) asked.push(request.url()); });
      const says = () => page.evaluate(() => document.querySelector(".weather summary").innerText.replace(/\s+/g, " "));
      const first = [];
      page.on("request", (request) => { if (request.url().endsWith("/api/weather")) first.push(request.url()); });
      await page.goto(new URL(address, home).href);
      if (address === "/") {
        await page.waitForTimeout(500);
        assert.equal(first.length, 0, "the home page asks for the weather while the card is far away");
        await page.locator(".weather").scrollIntoViewIfNeeded();
      }
      await page.waitForFunction(() => /\d°/.test(document.querySelector(".weather summary").innerText));
      assert.doesNotMatch(await says(), /Checking|Now/);
      assert.equal(first.length, 1, "it asks for the first forecast more than once");
      await page.locator(".weather summary").press("Enter");
      await page.waitForTimeout(300);
      assert.deepEqual(asked, [], "a look asks the weather service");

      await page.route("**/api/weather", (route) => route.fulfill({ status: 503 }));
      await page.reload();
      await page.locator(".weather").scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelector(".weather summary").innerText.includes("No answer right now"));
      assert.match(await says(), /^–°/);
      assert.deepEqual(asked, [], "the page asks the weather service by itself when our own answer fails");
      await page.locator(".weather summary").press("Enter");
      const opened = Date.now();
      while (!asked.length && Date.now() - opened < 5000) await page.waitForTimeout(20);
      assert.notEqual(asked.length, 0, "the card gives up although somebody opened it");
    });
  });

test("the color menu on the home page keeps the focus when it shuts", async () => {
  await inBrowser("chromium", ["/"], async (page) => {
    await page.goto(home);
    await page.locator(".table .pull-menu").scrollIntoViewIfNeeded();
    await page.waitForSelector(".pull-menu label[style*='--_angle']", { state: "attached" });
    await page.locator(".pull-menu :checked").focus();
    await page.waitForSelector(".table .stop", { state: "hidden" });
    await page.keyboard.press("Enter");
    await page.waitForSelector(".pull-menu.is-open");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await page.waitForSelector(".pull-menu:not(.is-open)");
    assert.ok(await page.evaluate(() => document.activeElement.matches(".pull-menu [value=rose]:checked")));
  });
});

test("the task card on the home page is cut and drawn", async () => {
  const [cut] = await inBrowser("chromium", ["/"], async (page) => {
    await page.goto(home);
    const note = page.locator(".table .task-text");
    await note.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    return note.evaluate((text) => getComputedStyle(text, "::before").clipPath);
  });
  assert.match(cut, /^shape\(/);
});

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: a thing and its name turn as one, and the still light does not turn with them`, async () => {
    await inBrowser(engine, ["/"], async (page) => {
      for (const width of [1512, 412]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(home);
        const things = await page.locator(".table [data-thing]").evaluateAll((all) => all.map((thing) => {
          const angleOf = (one) => {
            let turn = 0;
            for (let at = one; at; at = at.parentElement) turn += parseFloat(getComputedStyle(at).rotate) || 0;
            return turn;
          };
          const angle = angleOf(thing.querySelector(".sticker"));
          /* Each shade takes the turn out of the light (formed.css, aspects/relief.css). lamp-in-browser measures it on the screen. */
          const style = getComputedStyle(thing.querySelector(".sticker")), light = parseFloat(style.getPropertyValue("--thejase-light-azimuth")) - parseFloat(style.getPropertyValue("--thejase-thing-turn"));
          return { name: thing.dataset.thing, angle, ofName: angleOf(thing.querySelector(".name a")), light: light + angle };
        }));
        assert.ok(things.some(({ angle }) => angle), "nothing is turned");
        for (const { name, angle, ofName, light } of things) {
          assert.equal(ofName, angle, `${name} at ${width}`);
          assert.ok(Math.abs(light - 330) < 0.1, `the light on ${name} comes from ${light}`);
        }
      }
    });
  });
