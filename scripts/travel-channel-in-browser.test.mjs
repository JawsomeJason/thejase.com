import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import { home } from "./in-browser.mjs";

const SPINS = 30;
const WAYS = {
  pointer: { options: {}, press: (link) => link.click() },
  finger: { options: { hasTouch: true, viewport: { width: 412, height: 915 } }, press: (link) => link.tap() },
  keyboard: { options: {}, press: async (link) => { await link.focus(); await link.press("Enter"); } },
};

async function open(browser, options) {
  const page = await browser.newPage(options);
  await page.goto(`${home}/travel-channel/#map/home`);
  const map = page.locator(".travel-channel-map");
  await page.waitForFunction(() => document.querySelector(".travel-channel-map").dataset.ready === "");
  return {
    page,
    place: () => page.evaluate(() => location.hash.replace("#map/", "")),
    city: () => map.locator(".city h1").textContent(),
    menu: map.getByRole("navigation", { name: "Travel Channel" }).getByRole("link", { name: "Places & Trips" }),
    globe: map.getByRole("link", { name: "Spin the Globe" }),
    again: map.getByRole("link", { name: "Spin Again!" }),
    close: map.getByRole("button", { name: "Close" }),
    back: page.locator("#map .address-bar").getByRole("button", { name: "Back" }),
    region: map.getByRole("link", { name: "Europe", exact: true }),
    spot: map.getByRole("link", { name: "on the map of the world" }),
  };
}

for (const engine of ["chromium", "webkit", "firefox"]) {
  test(`${engine}: the menu leads to the map, and the globe is there from every page`, async (t) => {
    const browser = await playwright[engine].launch();
    t.after(() => browser.close());
    await Promise.all(Object.entries(WAYS).map(async ([way, { options, press }]) => {
      const { place, city, menu, globe, again, close, back, region, spot } = await open(browser, options);
      const at = async (wanted) => assert.equal(await place(), wanted, way);
      await press(menu);
      await at("places-trips");
      await press(region);
      await at("europe");
      await press(globe);
      const first = await city();
      await press(again);
      assert.notEqual(await city(), first, way);
      const second = await city();
      await press(close);
      assert.equal(await again.count(), 0, way);
      assert.equal(await city(), second, way);
      assert.equal(await globe.isVisible(), true, way);
      await press(spot);
      await at("places-trips");
      await press(back);
      assert.equal(await city(), second, way);
      await press(menu);
      await press(menu);
      await at("places-trips");
    }));
  });
}

test("the globe never says the same city twice in a row, also after a walk through the map", async (t) => {
  const browser = await playwright.chromium.launch();
  t.after(() => browser.close());
  const { city, menu, globe, again } = await open(browser);
  await globe.click();
  const cities = [await city()];
  for (let spin = 1; spin < SPINS; spin++) {
    if (spin % 7) await again.click();
    else {
      await menu.click();
      await globe.click();
    }
    cities.push(await city());
  }
  assert.deepEqual(cities.filter((name, i) => name === cities[i - 1]), []);
  assert.equal(new Set(cities.slice(0, 20)).size, 20);
});

test("Enter spins again and again", async (t) => {
  const browser = await playwright.chromium.launch();
  t.after(() => browser.close());
  const { page, city, globe } = await open(browser);
  await globe.focus();
  const cities = [];
  for (let spin = 0; spin < 5; spin++) {
    await page.keyboard.press("Enter");
    cities.push(await city());
  }
  assert.equal(new Set(cities).size, 5);
});

test("the button under the window spins the globe, and every greeting fits its banner", async (t) => {
  const browser = await playwright.chromium.launch();
  t.after(() => browser.close());
  for (const width of [412, 1512]) {
    const { page, city, again } = await open(browser, { viewport: { width, height: 900 } });
    await page.getByRole("button", { name: "Spin the globe" }).click();
    const greetings = new Map();
    for (let spin = 0; spin < SPINS; spin++) {
      greetings.set(await city(), await page.locator(".travel-channel-map .greeting").evaluate((banner) => {
        const words = document.createRange();
        words.selectNodeContents(banner.querySelector("q"));
        return banner.getBoundingClientRect().bottom - words.getBoundingClientRect().bottom;
      }));
      await again.click();
    }
    assert.deepEqual([...greetings].filter(([, room]) => room < 2), [], `${width}`);
  }
});

test("the teaser in North America leads to Adam's guide, and Back leads to the teaser", async (t) => {
  const browser = await playwright.chromium.launch();
  t.after(() => browser.close());
  await Promise.all(Object.entries(WAYS).map(async ([way, { options, press }]) => {
    const { page, place, menu, back } = await open(browser, options);
    const map = page.locator(".travel-channel-map"), link = (name) => map.getByRole("link", { name, exact: true });
    await press(menu);
    await press(link("North America"));
    await press(link("Adam's Guide to Knoxville"));
    assert.equal(await place(), "tv-shows/man-v-food/episodes-travel-guides/ci.knoxville.map", way);
    assert.equal(await page.locator("#map .address-bar output").textContent(), "travelchannel.com/TV_Shows/Man_V_Food/Episodes_Travel_Guides/ci.Knoxville.map");
    assert.deepEqual(await map.locator(".listings h4").allTextContents(), ["Restaurants", "Activities", "Accommodations"]);
    assert.equal(await map.locator(".listings address").count(), 8);
    assert.equal(await map.locator(".listings a").count(), 0, "no address leads out of the site");
    await press(link("About the Episode"));
    assert.equal(await map.locator(".clips li").count(), 2);
    assert.equal(await map.locator(".clips :is(a, button, video)").count(), 0, "a clip without a film does not look as if it plays");
    await press(back);
    await press(back);
    assert.equal(await place(), "north-america", way);
    await press(link("Knoxville"));
    assert.equal(await place(), "north-america/united-states/tennessee/knoxville", way);
  }));
});
