import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { chromium, firefox, webkit } from "playwright";

let { PAGE, VERCEL_OIDC_TOKEN } = process.env;

if (!PAGE) {
  const local = spawn(process.execPath, [fileURLToPath(new URL("local.mjs", import.meta.url))], { env: { ...process.env, PORT: "0" } });
  after(() => local.kill());
  const [printed] = await once(local.stdout, "data");
  [PAGE] = String(printed).split("\n");
}
const { origin } = new URL(PAGE);

async function openWindow(browser, options) {
  const context = await browser.newContext(options);
  context.setDefaultTimeout(15_000);
  await context.addInitScript(() => addEventListener("click", (event) => {
    const link = event.target.closest?.("a[href]");
    if (link && !/^https?:$/.test(link.protocol)) event.preventDefault();
  }, true));
  if (VERCEL_OIDC_TOKEN)
    await context.route(`${origin}/**`, async (route) =>
      route.continue({ headers: { ...(await route.request().allHeaders()), "x-vercel-trusted-oidc-idp-token": VERCEL_OIDC_TOKEN } }));
  const page = await context.newPage();
  page.on("pageerror", (error) => assert.fail(error));
  return page;
}

async function leaveAndClose(page) {
  await page.goto("about:blank");
  await page.context().close();
}

function personOn(page, index = 0) {
  const all = page.locator(".person").nth(index);
  const button = (name) => all.getByRole("button", { name }).click();
  return {
    all,
    button,
    field: all.getByRole("textbox"),
    log: all.getByRole("log"),
    status: (text) => all.locator(".status", { hasText: text }).waitFor().catch(async (error) => {
      const shown = await page.locator(".invitation, .status").allTextContents();
      throw new Error(`Waited for "${text}", but the page says: ${shown.join(" | ")}`, { cause: error });
    }),
    sees: (text) => all.locator("bdi", { hasText: text }).first().waitFor(),
    reads: () => all.locator("bdi").allTextContents(),
    write: async (text) => {
      await all.getByRole("textbox").fill(text);
      await all.getByRole("textbox").press("Enter");
    },
  };
}

async function startRoom(browser, prepare) {
  const page = await openWindow(browser);
  await prepare?.(page);
  await page.goto(PAGE);
  await page.getByRole("button", { name: "Start a room" }).press("Enter");
  const [ana, ben] = [personOn(page, 0), personOn(page, 1)];
  await ben.status("Connected, with Ana");
  return { page, ana, ben, link: await page.getByRole("link", { name: "Join from another window" }).getAttribute("href") };
}

async function twoWindows(browser) {
  const { page, ana, ben, link } = await startRoom(browser);
  await ana.write("before");
  await ben.sees("before");

  const far = await openWindow(browser);
  await far.goto(link);
  const cleo = personOn(far);
  await cleo.status("Connected, with Ana and Ben");
  await ana.status("Ben and Cleo");
  assert.deepEqual(await cleo.reads(), [], "someone new saw an earlier message");

  await cleo.field.pressSequentially("ty");
  await ana.status("Cleo is typing");
  await ana.status("Connected, with Ben and Cleo");
  await cleo.field.fill("");

  await far.evaluate(() => {
    window.states = [];
    new MutationObserver(() => {
      const state = document.querySelector(".is-mine small")?.textContent;
      if (state && state !== states.at(-1)) states.push(state);
    }).observe(document.querySelector(".messages"), { subtree: true, childList: true });
  });
  await cleo.write("hello from far");
  await ana.sees("hello from far");
  await cleo.all.getByText("Sent", { exact: true }).waitFor();
  assert.deepEqual(await far.evaluate(() => states), ["Sending", "Sent"]);

  await cleo.button("Refuse next message");
  await cleo.write("refused once");
  await cleo.all.getByText("Not sent.").waitFor();
  assert.ok(!(await ana.reads()).includes("refused once"), "a refused message was delivered");
  await cleo.button("Try again");
  await ana.sees("refused once");
  assert.ok(await cleo.field.evaluate((field) => field === document.activeElement), "a retry lost the focus");

  for (const round of [1, 2, 3]) {
    await cleo.button("Cut connection");
    await ana.status(/^Connected, with Ben$/);
    for (const part of ["a", "b"]) {
      await cleo.write(`away ${round}${part}`);
      await ana.write(`home ${round}${part}`);
    }
    assert.equal(await cleo.all.getByText("Waiting to send").count(), 2);
    if (round === 2) await cleo.status("Try 3");
    await cleo.button("Reconnect");
    await ana.sees(`away ${round}b`);
    await cleo.sees(`home ${round}b`);
  }
  await cleo.write(`<img src=x onerror="window.owned = 1">`);
  await ana.sees("<img src=x");
  assert.equal(await page.evaluate(() => window.owned), undefined);
  const both = await cleo.reads();
  assert.deepEqual(both, (await ana.reads()).slice(1), "the two windows differ");
  assert.equal(new Set(both).size, 15, "a message is missing or doubled");

  await leaveAndClose(far);
  await ana.status(/^Connected, with Ben$/);
  await leaveAndClose(page);
}

function loseAndDrop(text, lost, ending) {
  return (page) => page.routeWebSocket(/^wss?:/, (socket) => {
    const server = socket.connectToServer();
    const drop = () => {
      if (ending) return socket.send(JSON.stringify({ type: "ended", reason: ending }));
      server.close({ code: 4001 });
      socket.close({ code: 4001 });
    };
    let name;
    let isBroken = false;
    const pass = (way, forward) => (data) => {
      const frame = JSON.parse(data);
      if (frame.type === "joined") name = frame.name;
      const isMine = way === "message" ? frame.type === "say" : frame.from === name;
      if (!page.hasBroken && way === lost && isMine && frame.text === text) {
        isBroken = page.hasBroken = true;
        return drop();
      }
      if (!isBroken) forward.send(data);
    };
    socket.onMessage(pass("message", server));
    server.onMessage(pass("receipt", socket));
  });
}

async function dropsInFlight(browser) {
  for (const lost of ["message", "receipt"]) {
    const { page, ana, ben } = await startRoom(browser, loseAndDrop("in flight", lost));
    await ben.write("first");
    await ana.sees("first");
    await ana.write("in flight");
    await ana.write("after it");
    await ben.write("meanwhile");
    await ben.sees("after it");
    await ana.sees("meanwhile");
    await ana.all.getByText("Sent", { exact: true }).nth(1).waitFor();
    assert.ok(page.hasBroken, "the connection never dropped");
    const [anas, bens] = [await ana.reads(), await ben.reads()];
    assert.deepEqual(anas, bens, `the logs differ after a lost ${lost}`);
    assert.deepEqual(anas.toSorted(), ["after it", "first", "in flight", "meanwhile"]);
    assert.ok(anas.indexOf("in flight") < anas.indexOf("after it"));
    await leaveAndClose(page);
  }
}

async function unsentAtTheEnd(browser) {
  const { page, ana } = await startRoom(browser, loseAndDrop("too late", "message", "over"));
  await ana.button("Refuse next message");
  await ana.write("refused before");
  await ana.all.getByText("Not sent.").waitFor();
  const announcer = page.getByRole("status");
  await announcer.getByText("Not sent: refused before", { exact: true }).waitFor({ state: "attached" });
  await ana.write("too late");
  await ana.status("This room is over.");
  await announcer.getByText("Not sent: too late. This room is over. Nothing in it was kept.", { exact: true }).waitFor({ state: "attached" });
  assert.equal(await ana.all.getByText("Not sent.").count(), 2);
  await leaveAndClose(page);
}

async function privateRooms(browser) {
  const [room, other] = [await startRoom(browser), await startRoom(browser)];
  await room.ana.write("private");
  await room.ben.sees("private");
  await other.ana.write("elsewhere");
  await other.ben.sees("elsewhere");
  assert.deepEqual(await other.ben.reads(), ["elsewhere"], "a message reached another room");

  const guests = await Promise.all([1, 2, 3].map(() => openWindow(browser)));
  for (const guest of guests.slice(0, 2)) {
    await guest.goto(room.link);
    await personOn(guest).status("Connected, with");
  }
  await guests[2].goto(room.link);
  await guests[2].getByText("This room is full.", { exact: true }).waitFor();
  await guests[2].goto(room.link.replace(/.{8}$/, "AAAAAAAA"));
  await guests[2].getByText(/^This room is over\./).waitFor();
  for (const { page } of [room, other]) await leaveAndClose(page);
  for (const guest of guests) await leaveAndClose(guest);
}

async function readersPlace(browser) {
  const { page, ana, ben } = await startRoom(browser);
  await ben.button("Cut connection");
  const lines = Array.from({ length: 14 }, (_, i) => `line ${i}`);
  for (const line of lines) await ben.write(line);
  await ben.button("Reconnect");
  await ana.sees("line 13");
  assert.deepEqual(await ana.reads(), lines, "a long queue lost its order");

  await ana.log.press("Home");
  await page.waitForFunction(() => document.querySelector(".log").scrollTop === 0);
  await ben.write("while you read");
  await ana.all.getByRole("button", { name: "1 new message" }).waitFor();
  assert.equal(await ana.log.evaluate((log) => log.scrollTop), 0, "a new message moved the reader");
  await page.getByRole("status").getByText("while you read").waitFor({ state: "attached" });
  await ana.button("1 new message");
  await page.waitForFunction(() => {
    const log = document.querySelector(".log");
    return log.scrollHeight - log.clientHeight - log.scrollTop < 4;
  });
  await leaveAndClose(page);
}

test("in each engine", { concurrency: true }, (t) => Promise.all([chromium, firefox, webkit].map((engine) =>
  t.test(engine.name(), async (t) => {
    const browser = await engine.launch();
    try {
      await t.test("two windows agree after three drops", () => twoWindows(browser));
      await t.test("a drop while a message is in flight loses and doubles nothing", () => dropsInFlight(browser));
      await t.test("a message left unsent when a room ends is announced once", () => unsentAtTheEnd(browser));
      await t.test("a room is private, and has a cap", () => privateRooms(browser));
      await t.test("a reader keeps their place, and a long queue its order", () => readersPlace(browser));
    } finally {
      await browser.close();
    }
  }))));
