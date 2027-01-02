import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import { home, inBrowser, stayHome } from "./in-browser.mjs";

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

const MOST_BESIDE_PX = 1, SEARCH_PX = 9;

const straightenCards = () => document.querySelectorAll(".table > ul > li").forEach((card) => { card.style.rotate = "none"; });
const roomInCards = () => [...document.querySelectorAll(".table > ul > li")].map((card) => {
  const sticker = card.querySelector(".sticker").getBoundingClientRect();
  const thing = card.querySelector(".sticker > *");
  const inFlow = [...thing.children].filter((part) => !["absolute", "fixed"].includes(getComputedStyle(part).position));
  const parts = (inFlow.length ? inFlow : [thing])
    .map((part) => part.getBoundingClientRect())
    .filter(({ width, height }) => width > 1 && height > 1);
  return {
    name: card.dataset.thing,
    parts: parts.length,
    left: Math.min(...parts.map(({ left }) => left)) - sticker.left,
    right: sticker.right - Math.max(...parts.map(({ right }) => right)),
  };
});

test("what a small card holds stands in the middle of the card, at rest, under the pointer and after a pull", async () => {
  const wrong = [];
  await inBrowser("chromium", ["/", "/labs/"].flatMap((address) => [412, 1151, 1512].map((width) => ({ address, width }))), async (page, { address, width }) => {
    await page.setViewportSize({ width, height: 1063 });
    await page.goto(home + address);
    await page.evaluate(straightenCards);
    const measure = async (when) => {
      for (const { name, parts, left, right } of await page.evaluate(roomInCards)) {
        if (!parts || !(Math.abs(left - right) <= MOST_BESIDE_PX)) wrong.push(`${address} at ${width}, ${when}: ${name} has ${left.toFixed(1)} px at the left and ${right.toFixed(1)} px at the right`);
      }
    };
    await measure("at rest");
    const swatch = page.locator(".table .pull-swatch");
    await swatch.scrollIntoViewIfNeeded();
    await swatch.hover();
    await page.waitForTimeout(300);
    await measure("under the pointer");
    const { x, y } = await swatch.boundingBox();
    await page.mouse.down();
    await page.mouse.move(x + 60, y + 20, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(500);
    await measure("after a pull");
  });
  assert.deepEqual(wrong, []);
});

const baresPaint = (selector) => `${selector} > :not(.tile-foot) { visibility: hidden !important }`;
const lightFromAbove = async (page, { x, y, tall }) => {
  await page.mouse.move(x, y - tall - 40, { steps: 3 });
  await page.waitForTimeout(700);
};
const paintBesideBox = async (page, selector) => {
  await page.evaluate((selector) => document.querySelector(selector).scrollIntoView({ block: "center" }), selector);
  const boxOf = () => page.evaluate((selector) => {
    const node = document.querySelector(selector), { x, y, width, height } = node.getBoundingClientRect();
    return { x: x + width / 2, y: y + height / 2, half: node.offsetWidth / 2, tall: node.offsetHeight / 2 };
  }, selector);
  await lightFromAbove(page, await boxOf());
  const { x, y, half } = await boxOf();
  const clip = { x: Math.floor(x - half - 14), y: Math.floor(y - 3), width: Math.ceil(2 * half + 29), height: 6 };
  const picture = (await page.screenshot({ clip, style: baresPaint(selector) })).toString("base64");
  return page.evaluate(async ({ picture, edges, far }) => {
    const image = new Image();
    image.src = `data:image/png;base64,${picture}`;
    await image.decode();
    const { width, height } = image, canvas = new OffscreenCanvas(width, height).getContext("2d");
    canvas.drawImage(image, 0, 0);
    const { data } = canvas.getImageData(0, 0, width, height);
    const light = Array.from({ length: width }, (_, column) => { let sum = 0; for (let row = 0; row < height; row++) for (let part = 0; part < 3; part++) sum += data[(row * width + column) * 4 + part]; return sum; });
    return edges.map((edge) => {
      let best = 0, at = 0;
      for (let column = Math.max(1, Math.ceil(edge - far)); column <= Math.min(width - 1, edge + far); column++) {
        const step = Math.abs(light[column] - light[column - 1]);
        if (step > best) [best, at] = [step, column];
      }
      return Math.round((at - edge) * 10) / 10;
    });
  }, { picture, edges: [x - half - clip.x, x + half - clip.x], far: SEARCH_PX });
};

for (const bar of [0, 15])
  test(`the paint of a card and of a tile lies on its box, with a scroll bar of ${bar} px`, async (t) => {
    const browser = await playwright.chromium.launch({ args: ["--use-angle=metal"], ignoreDefaultArgs: ["--hide-scrollbars"] });
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 1151, height: 1063 } });
    await stayHome(page.context());
    await page.goto(home);
    await page.addStyleTag({ content: `::-webkit-scrollbar { width: ${bar}px }` });
    assert.equal(await page.evaluate(() => innerWidth - document.documentElement.clientWidth), bar);
    await page.waitForFunction(() => document.documentElement.dataset.draws === "paper");
    await page.waitForTimeout(500);
    const wrong = [];
    for (const selector of ["menu", "task", "thermostat"].map((name) => `.table [data-thing="${name}"] > .sticker`).concat("#kickstarter")) {
      const beside = await paintBesideBox(page, selector);
      if (beside.some((px) => Math.abs(px) > MOST_BESIDE_PX)) wrong.push(`${selector}: ${beside.join(" px at the left and ")} px at the right`);
    }
    assert.deepEqual(wrong, []);
  });
