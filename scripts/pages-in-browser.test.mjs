import assert from "node:assert/strict";
import path from "node:path";
import { before, test } from "node:test";
import { PAGES, home, inBrowser, visit } from "./in-browser.mjs";

function titlesCutCoveredOrMissing({ titles, discs }) {
  const film = document.querySelector(".small-film"), caption = film.querySelector("figcaption"), state = film.classList.contains("is-waiting") ? "at rest" : "playing";
  const wrong = [];
  caption.replaceChildren(document.createElement("b"));
  for (const disc of discs)
    for (const [name, title] of Object.entries(titles))
      for (let width = 180; width <= 1200; width += 20) {
        Object.assign(film.style, { inlineSize: `${width}px`, maxInlineSize: "none", aspectRatio: disc ? "19 / 11.5" : "" });
        film.style.setProperty("--thejase-film-disc", disc ? `${width * disc}px` : "64px");
        caption.firstChild.textContent = title;
        const range = document.createRange();
        range.selectNodeContents(caption.firstChild);
        const box = film.getBoundingClientRect(), row = film.querySelector(".film-row");
        const parts = [film.querySelector(".film-play"), ...(state === "playing" ? row.children : [])].map((part) => part.getBoundingClientRect());
        const lines = [...range.getClientRects()], meets = (a, b) => a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
        const seen = lines.filter((line) => meets(line, box));
        const at = `${name}, ${state}, ${width}px, button ${disc ? "of the table" : "64px"}`;
        if (seen.length && seen.length < lines.length) wrong.push(`${at}: a part of the title is gone`);
        if (seen.some((line) => line.top < box.top || line.bottom > box.bottom || line.left < box.left || line.right > box.right)) wrong.push(`${at}: cut`);
        if (seen.some((line) => parts.some((part) => meets(line, part)))) wrong.push(`${at}: on a control`);
        if (!seen.length && name === "short" && width >= 240) wrong.push(`${at}: not shown, and it has room`);
      }
  return wrong;
}

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: no page has an error, and none scrolls by itself while its story plays`, async () => {
    assert.deepEqual((await inBrowser(engine, PAGES, visit)).flat(), []);
  });

for (const engine of ["chromium", "webkit"])
  test(`${engine}: on a phone no page has an error, and none gets wider than the window while its story plays`, async () => {
    const onPhone = async (page, address) => {
      await page.setViewportSize({ width: 390, height: 844 });
      return visit(page, address);
    };
    assert.deepEqual((await inBrowser(engine, PAGES, onPhone)).flat(), []);
  });

test("nothing stands past the right edge of a page, on a phone, a laptop and a large window", async () => {
  const others = ["/resume/", "/labs/", "/labs/lcars/", "/labs/live-chat/"];
  const wrong = await inBrowser("chromium", [...PAGES, ...others], async (page, address) => {
    const wide = [];
    for (const [width, height] of [[360, 740], [412, 860], [1512, 830], [3078, 1324]]) {
      await page.setViewportSize({ width, height });
      await page.goto(home + address);
      const past = await page.evaluate(() => {
        // A strip at the side opens from outside the window, and a clipped part is not seen.
        const parts = [...document.querySelectorAll("body > header *, main, main > *, main .frame, main .tab, main .tile, body > footer *")];
        return parts.filter((part) => part.getBoundingClientRect().right > innerWidth + 1 && part.checkVisibility() && !part.closest(".ways, [inert]")).map((part) => `${part.tagName.toLowerCase()}.${part.className}`)[0]
          ?? (document.documentElement.scrollWidth > innerWidth ? "the page scrolls sideways" : undefined);
      });
      if (past) wide.push(`${address} at ${width}: ${past}`);
    }
    return wide;
  });
  assert.deepEqual(wrong.flat(), []);
});

for (const engine of ["chromium", "webkit", "firefox"]) for (const start of ["its address", "the wall"])
  test(`${engine}: from ${start} the countertops lead through the gallery and the how-to back to FrontDoor`, async () => {
    const [path] = await inBrowser(engine, [start], async (page) => {
      const at = async (hash) => { await page.waitForFunction((hash) => location.pathname + location.hash === hash && [...document.querySelectorAll("#mvp *")].find(({ screens }) => screens)?.screens.now() === hash.split("/").at(-1), hash, { timeout: 8000 }); return hash; };
      /* A press during the move makes Playwright scroll to look for its link, and a scroll takes the outlines away. */
      const press = async (selector) => {
        await page.waitForFunction(() => !document.activeViewTransition);
        await page.locator(`#mvp .view ${selector}`).last().click();
      };
      const path = [];
      if (start === "the wall") {
        await page.goto(`${home}/`);
        await page.locator('a[href="/hgtv/"]').first().click();
        await page.waitForURL("**/hgtv/**");
      } else await page.goto(`${home}/hgtv/#mvp/kitchens`);
      await page.locator("#mvp").scrollIntoViewIfNeeded();
      await press('a[href="#mvp/countertops"]');
      path.push(await at("/hgtv/#mvp/countertops"));
      await press('a[href="#mvp/countertops-gallery-1"]');
      for (const number of [2, 3, 4, 5]) {
        await at(`/hgtv/#mvp/countertops-gallery-${number - 1}`);
        await press(".photo a");
      }
      path.push(await at("/hgtv/#mvp/countertops-gallery-5"));
      await press('a[href="/diy-network/#mvp/install-a-countertop"]');
      path.push(await at("/diy-network/#mvp/install-a-countertop"));
      await press('.parts a:has-text("Videos")');
      path.push(await page.locator("#mvp .hotspots i").first().waitFor({ state: "attached", timeout: 3000 }).then(() => "outlines", () => "no outlines"));
      await press('a[href="/hgtv/#mvp/countertops"]');
      path.push(await at("/hgtv/#mvp/countertops"));
      await press('a[href="#mvp/mortgage-calculator"]');
      await press(".loan button");
      path.push(await page.locator("#mvp .result h3").textContent());
      return path;
    });
    assert.deepEqual(path, ["/hgtv/#mvp/countertops", "/hgtv/#mvp/countertops-gallery-5", "/diy-network/#mvp/install-a-countertop", "outlines", "/hgtv/#mvp/countertops", "Your monthly payment is $3,003.68"]);
  });

test("a project that is slow to come says so, and no outline calls its link dead", async () => {
  const [seen] = await inBrowser("chromium", ["/diy-network/#mvp/kitchens"], async (page, address) => {
    await page.goto(home + address);
    await page.waitForFunction(() => [...document.querySelectorAll("#mvp *")].some(({ screens }) => screens));
    let come;
    await page.route("**/projects.*.js", async (route) => { await new Promise((done) => { come = done; }); await route.continue(); });
    await page.locator('#mvp .view a[href="#mvp/install-a-countertop"]').first().click();
    await page.waitForTimeout(800);
    const wait = [await page.locator("#mvp output").textContent(), await page.locator("#mvp .hotspots").count()];
    come();
    await page.locator("#mvp .view h2").getByText("How To Install a Kitchen Countertop").waitFor();
    return [...wait, await page.locator("#mvp output").textContent()];
  });
  assert.deepEqual(seen, ["Loading…", 0, "diynetwork.com/how-to/how-to-install-a-kitchen-countertop/index.html"]);
});

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: a press on the film of the table counts when it comes before the scripts of the table`, async (t) => {
    const [plays] = await inBrowser(engine, ["/"], async (page) => {
      await page.route(/\/table\.[^/]*\.js$/, (route) => route.abort());
      await page.goto(home);
      const film = page.locator(".film-player");
      if (!(await film.count())) return;
      await film.scrollIntoViewIfNeeded();
      await film.getByRole("button").click();
      return page.waitForFunction(() => !document.querySelector(".film-player.is-waiting"), null, { timeout: 5000 }).then(() => true, () => false);
    });
    if (plays === undefined) return t.skip("the film is not on the table");
    assert.ok(plays, "the press was lost");
  });

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: a tile opens and a film starts without a movement for people who ask for less motion`, async () => {
    const [moves] = await inBrowser(engine, ["/"], async (page) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(home);
      const movesOf = (part) => part.evaluate(async (element) => {
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        return element.getAnimations({ subtree: true }).map((move) => `${move.transitionProperty ?? move.animationName} on ${move.effect.target.className || move.effect.target.localName}`);
      });
      const tile = page.locator('.tile[data-brand="kickstarter"]');
      await tile.hover();
      const opening = await movesOf(tile);
      await page.goto(`${home}/labs/film-player/`);
      const film = page.locator(".small-film.is-waiting").first();
      await film.scrollIntoViewIfNeeded();
      const player = await film.elementHandle();
      await film.getByRole("button").first().click();
      return { opening, starting: await movesOf(player) };
    });
    assert.deepEqual(moves, { opening: [], starting: [] });
  });

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: the title of a film is whole or not shown, and lies on no control, at every width of the player`, async () => {
    const [wrong] = await inBrowser(engine, ["/labs/film-player/"], async (page, address) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(home + address);
      const film = page.locator(".small-film.is-waiting");
      await film.waitFor();
      const cases = { titles: { short: "A marble run", long: "How a cup, three rails and a marble became the first toy of a child", "two lines": "A marble run for a wall that has a window" }, discs: [0, 3.4 / 19] };
      await film.hover();
      const atRest = await page.evaluate(titlesCutCoveredOrMissing, cases);
      await film.getByRole("button").first().click();
      await page.locator(".small-film:not(.is-waiting)").waitFor();
      return [...atRest, ...await page.evaluate(titlesCutCoveredOrMissing, cases)];
    });
    assert.deepEqual(wrong, []);
  });
