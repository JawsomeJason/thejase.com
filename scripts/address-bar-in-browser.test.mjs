import assert from "node:assert/strict";
import { test } from "node:test";
import { brands, home, inBrowser } from "./in-browser.mjs";

const NO_WEB_PAGE = ["brightwheel #tokens", "clover-health #paste", "humu #library", "kickstarter #kds", "kickstarter #multi-select", "pagerduty #permissions"];
const NO_DATE = ["humu #library"];
const DATE = /^(?:(?:January|February|March|April|May|June|July|August|September|October|November|December) )?20\d\d$|^20\d\d to 20\d\d$/;
const WIDTHS = [1512, 412, 360];

const companies = brands.map((company) => `/${company}/`);
const near = (page, selector) => page.locator(selector).evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));

const openWithNoStory = async (page, address, id) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(home + address);
  await near(page, `#${id} .frame`);
  await page.waitForFunction((id) => document.querySelector(`#${id} [data-ready]`)?.pages, id);
  const part = page.locator(`#${id}`);
  return { part, address: part.getByRole("status", { name: "Address" }), back: part.getByRole("button", { name: "Back", exact: true }), forward: part.getByRole("button", { name: "Forward", exact: true }) };
};

for (const width of WIDTHS)
  test(`every window has the same bar with its date, at ${width} px`, async () => {
    const found = await inBrowser("chromium", companies, async (page, address) => {
      await page.setViewportSize({ width, height: 860 });
      await page.goto(home + address);
      return page.evaluate((company) => [...document.querySelectorAll(".frame:has(> .window)")].map((frame) => {
        const bars = frame.querySelectorAll(".address-bar"), [bar] = bars;
        const { shadowRoot } = frame.querySelector("[data-slot]").firstElementChild;
        const box = bar?.getBoundingClientRect(), own = bar && getComputedStyle(bar.querySelector("output"));
        return {
          name: `${company} #${frame.closest(".part").id}`,
          bars: bars.length,
          drawsOwn: Boolean(shadowRoot.querySelector("output[aria-label=Address], .addr")),
          look: bar && [box.height, box.left - frame.getBoundingClientRect().left, own.font, own.paddingInlineStart, frame.querySelector(".window").getBoundingClientRect().top - box.top - (frame.querySelector(".brands")?.offsetHeight ?? 0)].join(" | "),
          says: bar?.querySelector("output").textContent,
          isAddress: bar?.querySelector("output").ariaLabel === "Address",
          date: bar?.querySelector(".date")?.textContent,
          dateIsWhole: bar?.querySelector(".date")?.getBoundingClientRect().left >= bar?.querySelector("output").getBoundingClientRect().right - 1,
          caption: frame.parentElement.querySelector("figcaption")?.textContent,
          tooWide: document.documentElement.scrollWidth > innerWidth || (bar && box.right > innerWidth),
        };
      }), address.replaceAll("/", ""));
    });
    const windows = found.flat();
    const names = (list) => list.map(({ name }) => name).sort();
    assert.deepEqual(names(windows.filter(({ drawsOwn }) => drawsOwn)), [], "these draw a browser of their own");
    assert.deepEqual(names(windows.filter(({ bars }) => bars !== 1)), [], "these have no bar");
    assert.deepEqual(names(windows.filter(({ tooWide }) => tooWide)), []);
    assert.deepEqual(names(windows.filter(({ isAddress }) => !isAddress)), NO_WEB_PAGE, "these show no address");
    assert.deepEqual(windows.filter(({ name, date, dateIsWhole }) => (NO_DATE.includes(name) ? date : !DATE.test(date) || !dateIsWhole)), [], "these do not show their date whole");
    assert.deepEqual(names(windows.filter(({ caption }) => /20\d\d/.test(caption))), [], "these say the date two times");
    const pages = windows.filter(({ isAddress }) => isAddress);
    assert.equal(new Set(windows.map(({ look }) => look)).size, 1, JSON.stringify(windows.map(({ name, look }) => [name, look]), null, 1));
    assert.deepEqual(pages.filter(({ says }) => !/^([a-z]+\.)?[a-z]+\.com?(\/|$)/.test(says)), []);
  });

const WALKS = {
  "/hgtv/": { id: "mvp", links: [".months [href='#mvp/baths']", ".months [href='#mvp/storage']"], says: [/^frontdoor\.com\/Sell\/.*Kitchens\/55467$/, /Bath/, /Storage/] },
  "/diy-network/": { id: "mvp", links: [".topics [href='#mvp/baths']", ".topics [href='#mvp/storage']"], says: [/^diynetwork\.com\/maximum-value-projects-kitchens/, /baths/, /storage/] },
  "/travel-channel/": { id: "map", links: [".world [href='#Europe']", ".cities [href='#Europe/France/Paris']"], says: [/^travelchannel\.com$/, /Destinations\/Europe$/, /Destinations\/Europe\/France\/Paris$/] },
  "/food-network/": { id: "watch", links: ["header [data-go=section], nav + * [data-go=section], [data-go=section]", ".ten [data-r]"], says: [/^foodnetwork\.com$/, /recipes-and-cooking/, /^foodnetwork\.com\/recipes\//] },
};

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: back and forward follow the links, and an arrow that leads nowhere is not there`, async () => {
    await inBrowser(engine, Object.keys(WALKS), async (page, company) => {
      const { id, links, says } = WALKS[company];
      const { part, address, back, forward } = await openWithNoStory(page, company, id);
      const at = async (step, hasBack, hasForward) => {
        await page.waitForFunction(({ id, source }) => new RegExp(source).test(document.querySelector(`#${id} .address-bar output`).textContent), { id, source: says[step].source });
        assert.deepEqual([await back.isVisible(), await forward.isVisible()], [hasBack, hasForward], `${company} ${await address.textContent()}`);
      };
      await at(0, false, false);
      for (const [i, link] of links.entries()) {
        await part.locator(link).first().evaluate((element) => element.click());
        await at(i + 1, true, false);
      }
      await back.focus();
      await page.keyboard.press("Enter");
      await at(1, true, true);
      await page.keyboard.press("Enter");
      await at(0, false, true);
      assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), "Forward", `${company}: the focus goes to the arrow that is left`);
      await page.keyboard.press("Enter");
      await at(1, true, true);
      await part.locator(links[1]).first().evaluate((element) => element.click());
      await at(2, true, false);
    });
  });

test("back brings the page to the place where somebody left it", async () => {
  const [seen] = await inBrowser("chromium", ["/hgtv/"], async (page, address) => {
    const { part, back } = await openWithNoStory(page, address, "mvp");
    const top = () => part.locator(".view").evaluate((view) => Math.round(view.scrollTop));
    await part.locator(".view").evaluate((view) => { view.scrollTop = 240; });
    await part.locator(WALKS["/hgtv/"].links[0]).evaluate((element) => element.click());
    const opened = await top();
    await back.click();
    return [opened, await top()];
  });
  assert.deepEqual(seen, [0, 240]);
});

test("a tab of the six brands changes the address and the date", async () => {
  const [says] = await inBrowser("chromium", ["/food-network/"], async (page, address) => {
    const { part, address: bar, back } = await openWithNoStory(page, address, "video");
    const time = part.locator(".address-bar time"), says = async () => [await bar.textContent(), await time.textContent(), await time.getAttribute("datetime"), await back.isVisible()];
    await part.getByRole("tab", { name: "Food Network" }).click();
    const food = await says();
    await part.getByRole("tab", { name: "DIY Network" }).click();
    return [food, await says()];
  });
  assert.deepEqual(says, [["foodnetwork.com", "December 2010", "2010-12", false], ["diynetwork.com", "October 2010", "2010-10", false]]);
});

test("a press on back stops the film of the story", async () => {
  const [state] = await inBrowser("chromium", ["/hgtv/"], async (page, address) => {
    const { part, back } = await openWithNoStory(page, address, "mvp");
    await part.getByRole("button", { name: "February" }).click();
    await back.waitFor();
    await back.click();
    return part.locator(".play").getAttribute("data-state");
  });
  assert.equal(state, "yours");
});
