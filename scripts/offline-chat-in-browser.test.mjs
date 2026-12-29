import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import playwright from "playwright";

const code = readFileSync(new URL("../src/small-things/code/offline-chat.html", import.meta.url), "utf8");
const html = `<!doctype html><html lang="en"><title>Empty page</title><body>${code}`;
const ORDERS = 1000;
const ORDERS_ON_A_PAGE = 50;

const using = async (engine, options, use) => {
  const browser = await playwright[engine].launch();
  try {
    const page = await browser.newPage(options);
    const wrong = [];
    page.on("pageerror", ({ message }) => wrong.push(message));
    await use(page);
    assert.deepEqual(wrong, []);
  } finally {
    await browser.close();
  }
};
const box = (page, name) => page.getByRole("textbox", { name: `Message from ${name}` });
const log = (page, name) => page.getByRole("log", { name: `What ${name} sees` });
const plug = (page) => page.getByRole("switch", { name: "Connection" });
const write = async (page, name, text) => {
  await box(page, name).fill(text);
  await box(page, name).press("Enter");
};
const middleOf = async (locator) => {
  const { x, y, width, height } = await locator.boundingBox();
  return [x + width / 2, y + height / 2];
};
const drag = async (page, [fromX, fromY], [toX, toY]) => {
  await page.mouse.move(fromX, fromY);
  await page.mouse.down();
  await page.mouse.move(toX, toY, { steps: 5 });
  await page.mouse.up();
};

for (const engine of ["chromium", "webkit", "firefox"]) {
  test(`${engine}: both windows show the same after ${ORDERS} random orders of typing and pulling`, () => using(engine, {}, async (page) => {
    await page.addInitScript(() => {
      const due = [];
      let now = 0;
      window.setTimeout = (run, after = 0) => due.push({ run, at: now + after });
      window.pass = (time) => {
        for (const until = now + time; ; ) {
          due.sort((a, b) => a.at - b.at);
          if (!due.length || due[0].at > until) return void (now = until);
          const { run, at } = due.shift();
          now = at;
          run();
        }
      };
    });
    await page.route("http://chat.test/", (route) => route.fulfill({ contentType: "text/html", body: html }));
    for (let round = 0; round < ORDERS / ORDERS_ON_A_PAGE; round++) {
      await page.goto("http://chat.test/");
      const problem = await page.evaluate(({ round, orders }) => {
        let seed = round + 1;
        const random = (below) => {
          seed = (Math.imul(seed, 48271) >>> 0) % 2147483647;
          return seed % below;
        };
        const chats = [...document.querySelectorAll(".chat")];
        const plug = document.querySelector("[role=switch]");
        const read = () => chats.map((chat) => [...chat.querySelectorAll("li")].map((item) => item.childNodes[1].data));
        const written = [[], []];
        const first = read()[0].length;
        for (let order = 0; order < orders; order++) {
          for (let step = 0; step < 6; step++) {
            const what = random(4);
            if (what < 2) {
              const text = `${what} writes ${written[what].length + 1}`;
              written[what].push(text);
              chats[what].querySelector("textarea").value = text;
              chats[what].querySelector("form").requestSubmit();
            } else if (what === 2) plug.click();
            else window.pass(random(900));
          }
          if (plug.ariaChecked === "false") plug.click();
          window.pass(100_000);
          const [ana, ben] = read().map((texts) => texts.slice(first));
          const where = `page ${round}, order ${order}`;
          if (ana.join() !== ben.join()) return `${where}: the two sides differ`;
          for (const who of [0, 1]) if (ana.filter((text) => text.startsWith(who)).join() !== written[who].join()) return `${where}: a message is lost, doubled or late`;
        }
        return written.flat().length > orders ? "" : "hardly anything was written";
      }, { round, orders: ORDERS_ON_A_PAGE });
      assert.equal(problem, "");
    }
  }));

  for (const [size, viewport] of Object.entries({ wide: { width: 800, height: 600 }, narrow: { width: 390, height: 860 } }))
    test(`${engine}: the plug comes out and goes in by hand and by key, ${size}`, () => using(engine, { viewport }, async (page) => {
      await page.setContent(html);
      const socket = await middleOf(plug(page));
      const away = [socket[0] - 60, socket[1] - (size === "narrow" ? 50 : -90)];
      await drag(page, socket, away);
      assert.equal(await plug(page).getAttribute("aria-checked"), "false");
      assert.equal(await page.getByText("No connection").count(), 2);
      await write(page, "Ana", "One");
      await write(page, "Ben", "Two");
      await page.waitForTimeout(700);
      assert.match(await log(page, "Ana").textContent(), /OneWaiting$/);
      assert.match(await log(page, "Ben").textContent(), /TwoWaiting$/);
      await drag(page, await middleOf(plug(page)), socket);
      assert.equal(await plug(page).getAttribute("aria-checked"), "true");
      for (const name of ["Ana", "Ben"]) await page.waitForFunction((at) => /OneBen: Two$/.test(document.querySelectorAll(".chat-log")[at].textContent), ["Ana", "Ben"].indexOf(name));

      await plug(page).press("Space");
      assert.equal(await plug(page).getAttribute("aria-checked"), "false");
      await plug(page).press("Enter");
      assert.equal(await plug(page).getAttribute("aria-checked"), "true");
      await page.waitForTimeout(300);
      await page.mouse.click(...(await middleOf(plug(page))));
      assert.equal(await plug(page).getAttribute("aria-checked"), "false", "a click does not pull the plug");
    }));

  test(`${engine}: the box grows, and the log stays where somebody reads`, () => using(engine, { viewport: { width: 800, height: 600 } }, async (page) => {
    await page.setContent(html);
    const isAtEnd = (name) => log(page, name).evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop < 4);
    const height = async () => (await box(page, "Ana").boundingBox()).height;
    assert.ok(await isAtEnd("Ana"), "the log does not open at its end");
    const low = await height();
    await box(page, "Ana").pressSequentially("One");
    for (const line of ["Two", "Three"]) {
      await box(page, "Ana").press("Shift+Enter");
      await box(page, "Ana").pressSequentially(line);
    }
    assert.ok((await height()) > low + 30, "the box does not grow");
    await page.waitForTimeout(100);
    assert.ok(await isAtEnd("Ana"), "the box covers the newest message");
    await box(page, "Ana").fill("line\n".repeat(30));
    assert.ok((await height()) < 140, "the box grows without end");
    await box(page, "Ana").fill("");

    await log(page, "Ben").evaluate((el) => el.scrollTo(0, 20));
    await page.waitForTimeout(100);
    await write(page, "Ana", "Hello");
    const unread = page.getByRole("button", { name: "1 new" });
    await unread.waitFor();
    assert.equal(await log(page, "Ben").evaluate((el) => el.scrollTop), 20, "the log jumps");
    await unread.click();
    assert.ok(await isAtEnd("Ben"), "the button does not go to the new message");
    await page.waitForTimeout(100);
    assert.equal(await page.getByRole("button", { name: /new/ }).count(), 0);
  }));
}
