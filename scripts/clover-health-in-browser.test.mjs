import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import { cutIn, WIDTHS } from "./frame-fit.mjs";
import { focused, home, inBrowser, tabKey } from "./in-browser.mjs";

const ENGINES = ["chromium", "webkit", "firefox"];
const HEAD = "Claim\tOffice\tVisit\tCode\tPaid";
const claim = (number, paid = "80.00") => `${number}\tSample A\t6/4/2018\tDEMO-1\t${paid}`;
const NO_CLAIMS = /^Only one cell came in|^A picture came in|^Nothing came in|^No claim numbers came in/;

const open = async (page, address = "/clover-health/") => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(home + address);
  await page.locator("#paste .frame").evaluate((frame) => frame.scrollIntoView({ block: "start", behavior: "instant" }));
  await page.waitForSelector("#paste [data-ready]");
  const part = (selector) => page.locator(`.paste-cells ${selector}`);
  const paste = (text, picture) => part("#target").evaluate((field, [words, isPicture]) => {
    const clipboardData = new DataTransfer();
    if (words) clipboardData.setData("text/plain", words);
    if (isPicture) clipboardData.items.add(new File(["x"], "image.png", { type: "image/png" }));
    field.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true, composed: true }));
  }, [text, picture]);
  return { part, paste, said: () => part("#said").innerText() };
};

test("a paste answers with the number of claims, or says plainly what came in", async () => {
  await inBrowser("chromium", ["/clover-health/"], async (page) => {
    const { paste, said, part } = await open(page);
    const CASES = [
      ["a header row", `${HEAD}\r\n${claim("TEST-1")}\r\n`, /^1 claim added$/],
      ["an empty line", `${claim("TEST-1")}\n\t\t\t\t\n${claim("TEST-2")}`, /^2 claims added$/],
      ["a merged claim", `${claim("TEST-1")}\n${claim("")}`, /^1 claim added\s+1 row without a claim number left out\.$/],
      ["commas in numbers", `${claim("TEST-1", "1,204.50")}\n${claim("TEST-2", "1,204.50")}`, /^2 claims added$/],
      ["500 rows", [HEAD, ...Array.from({ length: 500 }, (_, at) => claim(`TEST-${at}`))].join("\n"), /^500 claims added$/],
      ["5,000 rows", Array.from({ length: 5000 }, (_, at) => claim(`TEST-${at}`)).join("\n"), /^5,000 claims added$/],
      ["only one cell", "TEST-1", /^Only one cell came in/],
      ["a sentence", "Please call me at 5.", NO_CLAIMS],
      ["a header alone", HEAD, /^No claim numbers came in/],
      ["dates in the first column", "6/4/2018\tDEMO-1\n6/5/2018\tDEMO-1", /^No claim numbers came in/],
      ["nothing", "", /^Nothing came in/],
      ["markup", claim("<img src=x onerror=alert(1)>1"), /^1 claim added$/],
    ];
    for (const [what, text, says] of CASES) {
      await paste(text);
      assert.match(await said(), says, what);
    }
    await paste("", true);
    assert.match(await said(), /^A picture came in/);
    await paste(claim("TEST-1"), true);
    assert.match(await said(), /^1 claim added$/, "the picture that Excel puts beside the text");
    assert.equal(await part("#said").getAttribute("role"), "status");
    assert.equal(await part("#target").inputValue(), "");
  });
});

for (const engine of ENGINES) {
  test(`${engine}: one copy and one paste by keys alone add nine claims`, async () => {
    await inBrowser(engine, ["/clover-health/"], async (page) => {
      const { part, said } = await open(page);
      await part("#copy").focus();
      await page.keyboard.press("Enter");
      assert.equal(await part("#told").innerText(), "10 rows copied");
      await page.keyboard.press("ControlOrMeta+v");
      await part(".added").waitFor({ timeout: 3000 });
      assert.equal(await said(), "9 claims added");

      await part("#cells").focus();
      await page.keyboard.press("ControlOrMeta+ArrowUp");
      await page.keyboard.press("ControlOrMeta+ArrowLeft");
      for (const key of ["Shift+ArrowRight", "Shift+ArrowDown", "Shift+ArrowDown", "ControlOrMeta+c"]) await page.keyboard.press(key);
      assert.equal(await part("#told").innerText(), "3 rows copied");
      for (let presses = 0; presses < 12 && (await focused(page)) !== "paste"; presses++) await page.keyboard.press(tabKey(engine));
      await page.keyboard.press("Enter");
      assert.equal(await said(), "2 claims added", "the button pastes at once what was copied in here");
    });
  });

  test(`${engine}: a file is saved, found and uploaded by keys, and Escape closes each window`, async () => {
    await inBrowser(engine, ["/clover-health/"], async (page) => {
      const { part, said } = await open(page);
      const enter = async (selector) => { await part(selector).focus(); await page.keyboard.press("Enter"); };
      await enter("#file");
      await enter("#save-as");
      await page.keyboard.press("Escape");
      assert.equal(await part("#saver").isVisible(), false);
      assert.equal(await focused(page), "file");
      await enter("#file");
      await enter("#save-as");
      await page.keyboard.type("claims");
      await page.keyboard.press("Enter");
      assert.equal(await part("#saved").innerText(), "Saved in Downloads");
      await enter("#choose");
      await enter("[data-folder=Desktop]");
      await part("#files input").first().focus();
      await page.keyboard.press("Space");
      await page.keyboard.press("Enter");
      assert.equal(await focused(page), "upload");
      await page.keyboard.press("Enter");
      assert.equal(await said(), "4 claims added", "the older file with the same name");
      await enter("#choose");
      await enter("[data-folder=Downloads]");
      await part("#files label:has(.today) input").focus();
      await page.keyboard.press("Space");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Enter");
      assert.equal(await said(), "9 claims added");
    });
  });
}

test("the film ends with the paste, and leaves the clipboard of the visitor alone", async () => {
  const browser = await playwright.chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1512, height: 860 } });
    await page.goto(home + "/clover-health/");
    await page.evaluate(() => addEventListener("copy", () => { window.isCopied = true; }, true));
    await page.locator("#paste .frame").evaluate((frame) => frame.scrollIntoView({ block: "start", behavior: "instant" }));
    await page.locator("#paste").getByRole("button", { name: "Or copy the cells" }).click();
    assert.equal(await page.locator(".paste-cells #saved").innerText(), "Saved in Downloads");
    await page.waitForFunction(() => document.querySelector("#paste .play").dataset.state === "ended", undefined, { timeout: 20_000 });
    assert.equal(await page.locator(".paste-cells #said").innerText(), "9 claims added");
    assert.equal(await page.evaluate(() => window.isCopied), undefined);
  } finally {
    await browser.close();
  }
});

test("a press that repeats itself still answers, so the page shows no hint", async () => {
  await inBrowser("chromium", ["/clover-health/"], async (page) => {
    const { part } = await open(page);
    for (const button of ["#choose", "#opener [data-cancel]", "#all", "#all", "#copy", "#copy", "#paste", "#copy", "#paste", "#c3-1", "#c3-1"]) {
      await part(button).click();
      await page.waitForTimeout(350);
      assert.equal(await page.locator("#paste .hotspots").count(), 0, button);
    }
  });
});

test("a finger reaches every button of the piece, and nothing stands out of its window", async () => {
  const browser = await playwright.chromium.launch();
  try {
    for (const [width, height] of [[412, 915], [360, 740], [820, 1180], [1200, 600], [3078, 1324]]) {
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 900 });
      const { part, paste } = await open(page);
      await paste("TEST-1");
      const faults = () => part(".desk").evaluate((desk, isTouch) => {
        const found = [];
        const frame = desk.getBoundingClientRect();
        const targets = [...desk.querySelectorAll("button")].filter((button) => button.getClientRects().length);
        for (const button of targets) {
          const { left, right, top, bottom, height } = button.getBoundingClientRect();
          if (left < frame.left || right > frame.right || top < frame.top || bottom > frame.bottom + 1) found.push(`${button.id} is out of the piece`);
          if (isTouch && height < 44) found.push(`${button.id} is ${height}px high`);
        }
        const area = desk.querySelector("#area").getBoundingClientRect();
        for (const part of desk.querySelectorAll("#said, #paste, .or, #chosen, #choose")) {
          const { top, bottom, height } = part.getBoundingClientRect();
          if (!height) continue;
          if (top < area.top || bottom > area.bottom) found.push(`${part.id || part.className} is out of the upload area`);
        }
        for (const cell of desk.querySelectorAll("[role=gridcell]")) if (cell.scrollWidth > cell.clientWidth) found.push(`${cell.textContent} is cut`);
        return found;
      }, width < 900);
      assert.deepEqual(await faults(), [], `${width}x${height}`);
      await part("#choose").click();
      await part("#files label").first().click();
      await part("#open").click();
      assert.deepEqual(await faults(), [], `${width}x${height} with a chosen file`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

/** Runs in the page: what of the piece somebody can not see whole when its frame stands at its place under the menu. */
const hiddenIn = (host) => {
  const { left, right, top, bottom } = host.closest(".window").getBoundingClientRect();
  const root = host.shadowRoot, found = [];
  const opened = root.querySelector(".system:not([hidden])");
  for (const thing of (opened ?? root).querySelectorAll("button, input[type=text], select, label, b, h2, h3, p, .or, [role=gridcell]")) {
    if (!thing.checkVisibility({ visibilityProperty: true }) || !thing.getClientRects().length || (!opened && thing.closest(".system"))) continue;
    const box = thing.getBoundingClientRect();
    if (box.left < left - 1 || box.right > right + 1 || box.top < top - 1 || box.bottom > bottom + 1) found.push(`${thing.id || thing.textContent.trim().slice(0, 24)} is outside`);
  }
  if (!opened) {
    const area = root.querySelector("#area").getBoundingClientRect(), said = root.querySelector("#said").getBoundingClientRect();
    if (said.top - area.top > 48) found.push(`the answer stands ${Math.round(said.top - area.top)}px under the top of the area`);
    if (parseFloat(getComputedStyle(root.querySelector("[role=gridcell]")).fontSize) < 10) found.push("the letters of the cells are under 10px");
  }
  return found;
};

for (const height of [1063, 860])
  test(`nothing is cut in any state of the paste, from ${WIDTHS[0]} to ${WIDTHS.at(-1)}px, in a window ${height}px high`, async () => {
    await inBrowser("chromium", ["/clover-health/"], async (page) => {
      await page.setViewportSize({ width: 1512, height });
      const { part, paste } = await open(page);
      const choose = async () => {
        await part("#choose").click();
        await part("#files label").first().click();
      };
      const STATES = {
        start: async () => {},
        copied: () => part("#copy").click(),
        added: () => part("#paste").click(),
        "added with a row left out": () => paste(`${claim("TEST-1")}\n${claim("")}`),
        refused: () => paste("TEST-1"),
        "the open window": choose,
        "a chosen file": () => part("#open").click(),
        "the save window": async () => {
          await part("#file").click();
          await part("#save-as").click();
        },
      };
      const wrong = [];
      for (const [state, reach] of Object.entries(STATES)) {
        await page.setViewportSize({ width: 1512, height });
        await reach();
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height });
          await page.locator("#paste .frame").evaluate((frame) => frame.scrollIntoView({ block: "start", behavior: "instant" }));
          await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
          const found = await page.locator(".paste-cells").evaluate((host, [most, ...code]) => {
            const [cutIn, hiddenIn] = code.map((one) => new Function(`return ${one}`)());
            return [...cutIn(host, most).map(({ name, how }) => `${name} is cut ${how}`), ...hiddenIn(host)];
          }, [3, cutIn.toString(), hiddenIn.toString()]);
          for (const fault of found) wrong.push(`${state} at ${width}: ${fault}`);
        }
      }
      assert.deepEqual(wrong, []);
    });
  });

for (const engine of ENGINES) {
  test(`${engine}: the member card closes and opens by keys, and focus goes with it`, async () => {
    await inBrowser(engine, ["/clover-health/"], async (page) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`${home}/clover-health/`);
      const part = (selector) => page.locator(`.my-clover ${selector}`);
      const focusComesBack = () => page.waitForFunction(() => document.querySelector(".my-clover").shadowRoot.activeElement?.id === "view", null, { timeout: 3000 });
      await page.waitForSelector(".my-clover[data-ready]");
      await part("dialog").scrollIntoViewIfNeeded();
      assert.ok(await part(".card").isVisible(), "the card is there at first");
      assert.ok(!(await part("#view").isVisible()), "nothing behind the card can be reached");

      await part("dialog form button").focus();
      await page.keyboard.press("Enter");
      await part("#view").waitFor({ state: "visible", timeout: 3000 });
      assert.ok(!(await part(".card").isVisible()));
      await focusComesBack();

      await page.keyboard.press("Enter");
      await part(".card").waitFor({ state: "visible", timeout: 3000 });
      await page.keyboard.press("Escape");
      await part("#view").waitFor({ state: "visible", timeout: 3000 });
      await focusComesBack();
    });
  });
}

test("the member card stands whole at each width, in type of one size", async () => {
  await inBrowser("chromium", ["/clover-health/"], async (page) => {
    const wrong = [], sizes = new Set();
    await page.goto(`${home}/clover-health/`);
    for (let width = 320; width <= 1920; width += 40) {
      await page.setViewportSize({ width, height: 1063 });
      wrong.push(...(await page.locator(".my-clover").evaluate((host, width) => {
        const root = host.shadowRoot, faults = [], dialog = root.querySelector("dialog"), card = root.querySelector(".card").getBoundingClientRect();
        if (dialog.scrollWidth > dialog.clientWidth) faults.push(`${width}: the card scrolls sideways`);
        for (const node of root.querySelectorAll(".card :is(h4, .member, dt, dd, .drugs)")) {
          const range = document.createRange();
          range.selectNodeContents(node);
          const words = range.getBoundingClientRect(), cell = (node.closest("dl > div") ?? node).getBoundingClientRect();
          if (words.right > Math.min(cell.right, card.right) + 0.5) faults.push(`${width}: "${node.textContent}" leaves its place`);
          if (node.matches(card.width < 325 ? "dt, dd" : "dt, dd, .member") && words.height > 1.9 * parseFloat(getComputedStyle(node).lineHeight)) faults.push(`${width}: "${node.textContent}" breaks`);
        }
        return faults;
      }, width)));
      sizes.add(await page.locator(".my-clover").evaluate(({ shadowRoot }) => [...shadowRoot.querySelectorAll("h3, h4, p, dt, dd, button")].map((node) => getComputedStyle(node).fontSize).join()));
    }
    assert.deepEqual(wrong, []);
    assert.equal(sizes.size, 1, "the app does not grow or shrink with its window");
  });
});
