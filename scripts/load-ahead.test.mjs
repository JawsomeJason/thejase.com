import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { serve } from "./serve.mjs";

/* No step is about speed. A limit only ends a run that hangs, and on a busy computer the browser alone can take more than 8 seconds to start. */
const LIMIT = 30_000;

/** Chromium loads no page ahead while a tool holds the page itself, as Playwright does. A tool that holds its tab may watch. */
async function holdTab(browser) {
  const [, , , toBrowser, fromBrowser] = browser.stdio;
  const waiting = new Map();
  const tab = { pages: [], requests: [], ahead: [] };
  let last = 0;
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++last;
    const settle = (act) => (value) => { clearTimeout(limit); waiting.delete(id); act(value); };
    const limit = setTimeout(() => waiting.get(id).reject(new Error(`${method} got no answer`)), LIMIT);
    waiting.set(id, { method, sessionId, resolve: settle(resolve), reject: settle(reject) });
    toBrowser.write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
  });
  const giveUp = (isLost) => { for (const { sessionId, reject } of [...waiting.values()]) if (isLost(sessionId)) reject(new Error("the page went away")); };
  const hear = ({ id, result, error, method, params }) => {
    if (id) return error ? waiting.get(id)?.reject(new Error(`${waiting.get(id).method}: ${error.message}`)) : waiting.get(id)?.resolve(result);
    if (method === "Network.requestWillBeSent") tab.requests.push(new URL(params.request.url).pathname);
    if (method === "Preload.prerenderStatusUpdated") tab.ahead.push([params.status, params.prerenderStatus].filter(Boolean).join(" "));
    if (method === "Target.attachedToTarget" && params.targetInfo.type === "page") {
      const session = params.sessionId;
      tab.pages.push({ session, isAhead: params.targetInfo.subtype === "prerender" });
      // A page loaded ahead answers nothing until it may run, so nothing here waits for an answer.
      const setUp = [["Preload.enable"], ["Network.enable"], ["Page.enable"], ["Page.addScriptToEvaluateOnNewDocument", { source: `(${watch})()` }], ["Runtime.runIfWaitingForDebugger"]];
      for (const [name, more] of setUp) send(name, more, session).catch(() => {});
    }
    if (method === "Target.detachedFromTarget") {
      tab.pages = tab.pages.filter(({ session }) => session !== params.sessionId);
      giveUp((session) => session === params.sessionId);
    }
  };
  let rest = "";
  fromBrowser.setEncoding("utf8").on("data", (text) => {
    const messages = (rest + text).split("\0");
    rest = messages.pop();
    for (const message of messages) hear(JSON.parse(message));
  });
  toBrowser.on("error", () => {});
  browser.once("exit", () => giveUp(() => true));

  // The tab the browser opens by itself may still be opening, and then it drops the first address it gets.
  const { targetId } = await send("Target.createTarget", { url: "about:blank", forTab: true });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  await send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, sessionId);
  const say = async (session, expression) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, returnByValue: true }, session);
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  return Object.assign(tab, { send, say });
}

function watch() {
  globalThis.log = { early: [] };
  const note = (what) => document.prerendering && log.early.push(what);
  const { play } = HTMLMediaElement.prototype;
  HTMLMediaElement.prototype.play = function () { note("a film played"); return play.call(this); };
  for (const name of ["pushState", "replaceState"]) { const own = history[name]; history[name] = function (...all) { note(name); return own.apply(this, all); }; }
  document.addEventListener("exhibit", () => { note("a window started"); log.started ??= performance.now(); });
  addEventListener("pagereveal", () => { log.isWalk = document.documentElement.hasAttribute("data-from-wall"); });
  addEventListener("pagereveal", ({ viewTransition }) => viewTransition?.ready.then(() => { log.types = [...viewTransition.types]; }).catch(() => {}));
}

test("a company page loads ahead while somebody points at its tile, and does nothing before the press", { timeout: 120_000 }, async (t) => {
  const folder = mkdtempSync(path.join(tmpdir(), "load-ahead-"));
  const site = await serve(fileURLToPath(new URL("../dist/", import.meta.url)));
  // Over a pipe the browser also stops by itself when this process is killed.
  // On a busy machine, Chromium starves or drops a page loaded ahead. The two switches after "headless" stop that.
  const browser = spawn(chromium.executablePath(), ["--headless=new", ...(process.platform === "linux" ? ["--no-sandbox"] : []), "--disable-renderer-backgrounding", "--disable-features=Prerender2MemoryControls", "--remote-debugging-pipe", `--user-data-dir=${folder}`, "--window-size=1512,900", "--no-first-run", "--no-startup-window"], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
  const gone = once(browser, "exit").catch(() => {});
  t.after(async () => {
    browser.kill("SIGKILL");
    await gone;
    site.close();
    rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  });

  const tab = await holdTab(browser);
  const until = async (isTrue, message) => {
    for (const end = Date.now() + LIMIT; Date.now() < end; await sleep(100, undefined, { signal: t.signal })) if (await isTrue()) return;
    assert.fail(`${message}. What Chromium says about the page ahead: ${tab.ahead.join(", ") || "nothing"}`);
  };
  const shown = () => tab.pages.find(({ isAhead }) => !isAhead)?.session;
  // A page that is being changed for another one cannot answer. The next look asks again.
  const holds = (session, expression) => () => tab.say(session(), expression).catch(() => false);

  await until(holds(shown, "true"), "the tab did not open");
  await tab.send("Page.navigate", { url: `${site.origin}/` }, shown());
  await until(holds(shown, "document.readyState === 'complete' && Boolean(document.querySelector('#kickstarter'))"), "the wall did not open");
  const [x, y] = await tab.say(shown(), "(() => { const { x, y, width } = document.querySelector('#kickstarter > a').getBoundingClientRect(); return [x + width / 2, y + 40]; })()");
  const wall = shown();
  const mouse = (type, more) => tab.send("Input.dispatchMouseEvent", { type, x, y, ...more }, wall);
  /* A hand never rests quite still. One movement alone can come before the browser knows the rules for loading ahead. */
  let nudge = 0;
  await until(async () => {
    await mouse("mouseMoved", { x: x + (nudge++ % 2) });
    await sleep(300);
    return tab.pages.some(({ isAhead }) => isAhead);
  }, "no page was loaded ahead");
  const ahead = tab.pages.find(({ isAhead }) => isAhead).session;
  const page = () => ahead;
  await until(holds(page, "location.pathname === '/kickstarter/' && document.readyState !== 'loading'"), "the page loaded ahead did not finish");
  await sleep(1500);
  // A page that is not shown gets no focus event, but its focused element does change.
  assert.deepEqual(await tab.say(ahead, "[document.prerendering, log.early, document.activeElement.localName]"), [true, [], "body"]);

  for (const type of ["mousePressed", "mouseReleased"]) mouse(type, { button: "left", clickCount: 1 }).catch(() => {});
  await until(holds(page, "performance.getEntriesByType('navigation')[0].activationStart > 0"), "the page loaded ahead was not the one that opened");
  await until(holds(page, "log.types?.includes('grow')"), "the tile did not grow into the page");
  assert.ok(await tab.say(ahead, "log.isWalk"), "the page did not know before its first picture that the visitor came from the wall");
  await until(holds(page, "[...document.querySelectorAll('.part.first *')].some(({ dataset }) => 'ready' in dataset)"), "the first window did not start after the press");
  assert.ok(await tab.say(ahead, "log.started > performance.getEntriesByType('navigation')[0].activationStart"), "a window started before the press");
  assert.deepEqual(await tab.say(ahead, "log.early"), []);

  await tab.say(ahead, "history.back()").catch(() => {});
  await until(holds(() => tab.pages.at(-1)?.session, "location.pathname === '/' && (({ top, bottom }) => top < innerHeight && bottom > 0)(document.querySelector('#kickstarter').getBoundingClientRect())"), "Back did not return to the tile");
  assert.ok(tab.requests.includes("/kickstarter/"), "the requests were not seen");
  assert.deepEqual(tab.requests.filter((address) => /^\/(?:api|contact|labs|resume-lcars)\//.test(address)), []);
});
