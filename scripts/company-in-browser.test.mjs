import assert from "node:assert/strict";
import path from "node:path";
import { after, before, test } from "node:test";
import playwright from "playwright";
import { LONGEST_STORY, brands, focused, home, inBrowser } from "./in-browser.mjs";

const ROOMY = [[1512, 830], [1100, 712], [900, 800], [3078, 1324], [2400, 800]];

/** The last size is a window of 1280 by 1024 at 400% zoom. */
const FOLLOWED = [[1512, 830], [1100, 696], [900, 720], [320, 256]];
const MOST_STOPS = 400;

/** Two windows on one page must not share a state: the second plays while the first has played, and then the first plays once more. */
async function playEach(page, address) {
  const wrong = [];
  page.on("pageerror", ({ message }) => wrong.push(message));
  await page.goto(home + address);
  const count = await page.evaluate(() => document.querySelectorAll(".play").length);
  for (const at of count ? [...Array(count).keys(), 0] : []) {
    const again = await page.evaluate((at) => {
      const foot = document.querySelectorAll(".play")[at];
      foot.closest(".part").scrollIntoView({ block: "start", behavior: "instant" });
      const hasPlayed = foot.dataset.state === "ended";
      if (hasPlayed) foot.querySelector("[data-icon]").click();
      return hasPlayed;   // a story starts in the click itself, so its state is no longer "ended"
    }, at);
    await page.waitForFunction((at) => document.querySelectorAll(".play")[at].dataset.state === "ended", at, { timeout: LONGEST_STORY }).catch(() => wrong.push(`window ${at + 1} did not finish its story${again ? " the second time" : ""}`));
  }
  return { count, wrong: wrong.map((what) => `${address}: ${what}`) };
}

test("the words beside a window stay in view under the tab, and all of them fit there", async () => {
  const stands = async (page, address) => {
    const wrong = [];
    await page.goto(home + address);
    for (const [width, height] of ROOMY) {
      await page.setViewportSize({ width, height });
      const said = await page.evaluate(async () => {
        const wrong = [];
        for (const [at, part] of [...document.querySelectorAll(".part:has(> figure)")].entries()) {
          const [words, tab, window, caption] = [".lead", ".tab", ".frame", "figcaption"].map((name) => part.querySelector(name));
          part.scrollIntoView({ block: "start", behavior: "instant" });
          const way = window.offsetHeight - words.offsetHeight - (caption?.offsetHeight ?? 0) - 8;
          if (way > 0) scrollBy({ top: Math.min(way, 300), behavior: "instant" });
          await new Promise(requestAnimationFrame);
          const [{ top, bottom }, over] = [words.getBoundingClientRect(), tab.getBoundingClientRect()];
          if (Math.abs(top - over.top) > 1) wrong.push(`window ${at + 1}: the words are ${Math.round(over.top - top)}px away from their place`);
          if (bottom > innerHeight) wrong.push(`window ${at + 1}: the words go ${Math.round(bottom - innerHeight)}px below the screen`);
        }
        return wrong;
      });
      wrong.push(...said.map((what) => `${address} at ${width} by ${height}, ${what}`));
    }
    return wrong;
  };
  assert.deepEqual((await inBrowser("chromium", brands.map((company) => `/${company}/`), stands)).flat(), []);
});

test("a company page begins right under the menu, however wide the window is", async () => {
  const browser = await playwright.chromium.launch();
  const page = await browser.newPage();
  const far = [];
  for (const width of [360, 412, 820, 1180, 1512, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const from of ["", "?wall"]) {
      if (from) {
        await page.goto(home);
        await page.evaluate(() => document.querySelector(".tile[data-brand=brightwheel] a").click());
        await page.waitForURL("**/brightwheel/");
      } else await page.goto(new URL("/brightwheel/", home).href);
      const room = await page.evaluate(() => document.querySelector(".sheet > .part").getBoundingClientRect().top - document.querySelector("body > .page-header").getBoundingClientRect().bottom);
      if (room > 48) far.push(`${width}px ${from ? "from the wall" : "opened directly"}: ${Math.round(room)}px`);
    }
  }
  await browser.close();
  assert.deepEqual(far, []);
});

test("no part that stays in place hides what has the focus on a company page", async () => {
  const follow = async (page, [company, [width, height]]) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height });
    await page.goto(`${home}/${company}/`);
    await page.waitForTimeout(500);
    const hidden = new Set();
    for (let stop = 0; stop < MOST_STOPS; stop++) {
      await page.keyboard.press("Tab");
      await page.evaluate(async () => {
        const place = () => {
          let focused = document.activeElement;
          while (focused.shadowRoot?.activeElement) focused = focused.shadowRoot.activeElement;
          const { left, top } = focused.getBoundingClientRect();
          return `${left} ${top}`;
        };
        const frame = () => new Promise(requestAnimationFrame);
        for (let before, now = place(); before !== now; now = place()) {
          before = now;
          await frame();
          await frame();
        }
      });
      const { isOver, name } = await page.evaluate(() => {
        let focused = document.activeElement;
        while (focused.shadowRoot?.activeElement) focused = focused.shadowRoot.activeElement;
        if (focused === document.body) return { isOver: true };
        const { left, top, width, height } = focused.getBoundingClientRect();
        const at = [0.1, 0.5, 0.9];
        const covers = at.flatMap((x) => at.map((y) => document.elementFromPoint(left + width * x, top + height * y))).map((seen) => {
          let part = seen;
          while (part && !/sticky|fixed/.test(getComputedStyle(part).position)) part = part.parentElement;
          return !seen || (part && !part.contains(focused) && !part.contains(focused.getRootNode().host ?? focused));
        });
        return { name: covers.every(Boolean) && (focused.getAttribute("aria-label") || focused.textContent.trim() || focused.tagName).slice(0, 40) };
      });
      if (isOver && stop) break;
      if (name) hidden.add(name);
    }
    return [...hidden].map((name) => `/${company}/ at ${width} by ${height}: ${name}`);
  };
  const walks = brands.flatMap((company) => FOLLOWED.map((size) => [company, size]));
  assert.deepEqual((await inBrowser("chromium", walks, follow)).flat(), []);
});

test("a button that has no words yet is not on the page", async () => {
  const empty = await inBrowser("chromium", brands.map((company) => `/${company}/`), async (page, address) => {
    await page.goto(home + address);
    return page.evaluate(() => [...document.querySelectorAll(".play > button")]
      .filter((button) => !button.textContent.trim() && button.checkVisibility({ visibilityProperty: true }))
      .map((button) => `${location.pathname}#${button.closest(".part").id}`));
  });
  assert.deepEqual(empty.flat(), []);
});

test("in a low window and on a phone the words beside a window scroll away", async () => {
  const positions = await inBrowser("chromium", [[1512, 640], [2400, 700], [390, 844]], async (page, [width, height]) => {
    await page.setViewportSize({ width, height });
    await page.goto(`${home}/${brands[0]}/`);
    return page.evaluate(() => getComputedStyle(document.querySelector(".lead")).position);
  });
  assert.deepEqual(positions, ["static", "static", "static"]);
});

test("all windows of one company play on one page, one after another, and the first plays again", async () => {
  const played = await inBrowser("chromium", brands.map((company) => `/${company}/`), playEach);
  assert.deepEqual(played.flatMap(({ wrong }) => wrong), []);
  assert.ok(played.some(({ count }) => count > 1), "no page has two windows that play");
});

test("with less motion a link leads from a company page to any other page without an error", async () => {
  const wrong = await inBrowser("chromium", [`/${brands[0]}/`, `/${brands.at(-1)}/`], async (page, from) => {
    const errors = [];
    page.on("pageerror", ({ message }) => errors.push(`${from}: ${message}`));
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const link of [".site-menu a[href='/resume/']", ".ways > [rel=prev]", "[data-wall]"]) {
      await page.goto(home);   // the strips and the path are there for somebody who comes from the wall
      await page.click(`.tile > a[href="${from}"]`);
      await page.waitForURL(home + from);
      const { pathname } = new URL(await page.locator(link).evaluate(({ href }) => href));
      await page.locator(link).click();
      await page.waitForURL((url) => url.pathname === pathname);
      await page.waitForTimeout(600);
    }
    return errors;
  });
  assert.deepEqual(wrong.flat(), []);
});

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: at the end of a page the ways to the next company stand whole above the footer`, async () => {
    const wrong = await inBrowser(engine, ["/humu/", "/food-network/", "/great-american-country/", "/contact/"], async (page, address) => {
      const found = [];
      for (const [width, height] of [[390, 844], [412, 860], [1512, 830]]) {
        await page.setViewportSize({ width, height });
        await page.goto(home);   // the ways are there for somebody who comes from the wall
      await page.goto(home + address);
        await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
        await page.waitForTimeout(300);
        found.push(...(await page.evaluate(() => {
          const foot = document.querySelector(".foot").getBoundingClientRect();
          const ways = [...document.querySelectorAll(".ways > a")];
          return ways.filter((way) => {
            const strip = way.querySelector(".strip").getBoundingClientRect();
            const left = Math.max(strip.left, 0) + 9, right = Math.min(strip.right, innerWidth) - 9;
            const mark = (way.querySelector("svg:not(.lucide)") ?? way).getBoundingClientRect();
            const isPressable = [left, right].every((x) => [strip.top + 9, strip.bottom - 9].every((y) => way.contains(document.elementFromPoint(x, y))));
            return strip.top < 0 || strip.bottom > foot.top || !isPressable || (innerWidth < 900 && (mark.left < 0 || mark.right > innerWidth));
          }).map((way) => way.rel);
        })).map((rel) => `${address} at ${width}: ${rel}`));
      }
      return found;
    });
    assert.deepEqual(wrong.flat(), []);
  });

test("what Tab reaches in a window is clear of the header and of the foot", async () => {
  const wrong = await inBrowser("chromium", ["pagerduty", "kickstarter", "food-network", "unicycle"].flatMap((company) => [[company, 1512, 830], [company, 412, 860]]), async (page, [company, width, height]) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`${home}/${company}/`);
    await page.waitForSelector(".part.first [data-ready], .part.first .old");
    const hidden = [];
    let seen = 0;
    for (let presses = 0; presses < 120; presses++) {
      await page.keyboard.press("Tab");
      const stop = await page.evaluate(() => {
        const host = document.activeElement;
        if (host.closest(".foot")) return "end";
        let element = host;
        while (element.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
        if (element === host) return;
        const box = element.getBoundingClientRect();
        const top = document.querySelector("body > .page-header").getBoundingClientRect().bottom;
        const bottom = Math.min(innerHeight, host.closest(".frame").querySelector(".play")?.getBoundingClientRect().top ?? innerHeight);
        const isOut = box.top < top - 1 || box.bottom > bottom + 1 || box.left >= innerWidth || box.right <= 0;
        const picture = element.querySelector(":scope > .pic");
        if (picture && getComputedStyle(picture).outlineStyle !== "solid") return `the picture of ${element.dataset.r}: no focus ring`;
        if (isOut && box.height < bottom - top) return `${element.getAttribute("aria-label") ?? element.textContent.trim().slice(0, 30)}: ${Math.round(box.top)} to ${Math.round(box.bottom)}`;
        return "clear";
      });
      if (stop === "end") break;
      if (stop) seen++;
      if (stop && stop !== "clear") hidden.push(`${company} at ${width}: ${stop}`);
    }
    if (seen < 5) hidden.push(`${company} at ${width}: Tab reached only ${seen} things`);
    return hidden;
  });
  assert.deepEqual(wrong.flat(), []);
});

test("no story starts while the focus is inside its window", async () => {
  const browser = await playwright.firefox.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1512, height: 900 } });
    await page.goto(`${home}/kickstarter/`);
    const played = () => page.evaluate(() => {
      const frame = document.querySelector(".frame:has(.play)");
      const host = [...frame.querySelectorAll("*")].find((element) => element.story);
      return { isInside: Boolean(host?.matches(":focus-within")), state: frame.querySelector(".play").dataset.state };
    });
    for (let press = 0; press < 90 && !(await played()).isInside; press++) {
      await page.keyboard.press("Tab");
      await page.waitForTimeout(60);
    }
    await page.waitForTimeout(1500);
    const { isInside, state } = await played();
    assert.ok(isInside, "Tab never came into the window with a story");
    assert.notEqual(state, "on");
  } finally {
    await browser.close();
  }
});

test("the film of the project loads on Play, starts silent, and its button turns the sound on", async () => {
  const browser = await playwright.chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1512, height: 900 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    const films = [];
    page.on("request", (request) => { if (request.url().endsWith(".mp4")) films.push(request.url()); });
    await page.goto(`${home}/kickstarter/`);
    const project = page.locator(".card-link");
    await project.scrollIntoViewIfNeeded();
    await page.waitForSelector(".card-link[data-ready]");
    await project.getByText("Tumble: A Marble Run").first().click();
    await project.locator(".play").waitFor();
    await page.waitForTimeout(800);
    assert.deepEqual(films, [], "the film loaded before Play");
    const look = () => project.locator("video").evaluate((film) => ({ isSilent: film.muted, loops: film.loop, hasCaptions: film.textTracks[0]?.mode === "showing" }));
    await project.locator(".play").click();
    await page.waitForFunction(() => document.querySelector(".card-link").shadowRoot.querySelector("video").currentTime > 0.2);
    assert.deepEqual(await look(), { isSilent: true, loops: false, hasCaptions: true });
    const sound = project.getByRole("button", { name: "Sound" });
    await sound.click();
    assert.equal((await look()).isSilent, false);
    assert.equal(await sound.getAttribute("aria-pressed"), "true");
  } finally {
    await browser.close();
  }
});

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: the strips between companies open for a pointer and for the keyboard`, async () => {
    const wrong = await inBrowser(engine, [`/${brands[1]}/`], async (page, address) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      const closed = [];
      for (const way of ["prev", "next"])
        for (const by of ["hover", "focus"]) {
          await page.goto(home);
          await page.click(`.tile > a[href="${address}"]`);
          await page.waitForURL(home + address);
          const link = page.locator(`.ways > [rel=${way}]`);
          await link.waitFor();
          if (by === "hover") await link.hover();
          else {
            await page.keyboard.press("Shift");
            await link.focus();
          }
          await page.waitForTimeout(200);
          const { left, right } = await link.locator(".strip").evaluate((strip) => strip.getBoundingClientRect());
          if (Math.min(right, await page.evaluate(() => innerWidth)) - Math.max(left, 0) < 118) closed.push(`${way} by ${by}: ${left} to ${right}`);
        }
      return closed;
    });
    assert.deepEqual(wrong.flat(), []);
  });

test("the slides of an old site turn only when the next picture is there", async () => {
  const wrong = await inBrowser("chromium", ["/hgtv/"], async (page, address) => {
    let arrive;
    const isAsked = new Promise((resolve) => { arrive = resolve; });
    await page.route("**/armchair.*", async (route) => arrive(() => route.continue()));
    await page.goto(home + address, { waitUntil: "commit" });
    const letGo = await isAsked;
    const runs = () => page.evaluate(() => document.querySelector("[data-slot].old").firstElementChild.classList.contains("run"));
    await page.locator("[data-slot].old .old-site").waitFor();
    await page.waitForTimeout(1500);
    const faults = await runs() ? ["the slides turned before the picture was there"] : [];
    letGo();
    await page.waitForFunction(() => document.querySelector("[data-slot].old > .run"), null, { timeout: 5000 }).catch(() => faults.push("the slides never turned"));
    return faults;
  });
  assert.deepEqual(wrong.flat(), []);
});
