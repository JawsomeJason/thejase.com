/**
 * Measures how long the main thread works for each frame while the mouse moves and the lamp goes with it, with the processor slowed four times.
 * A page over its line gives a warning and never an error, because a time changes with the computer that measures it.
 * Run after a build, on a quiet computer: node scripts/lamp-cost.mjs [folder of a build, or an address such as https://thejase.com]
 */
import path from "node:path";
import { chromium } from "playwright";
import { serve } from "./serve.mjs";
import { startOnlyOnCall } from "./speed-on-call.mjs";

startOnlyOnCall(["node scripts/lamp-cost.mjs", ...process.argv.slice(2)].join(" "));

const MEDIANS_OF_31_DECEMBER_2026_MS = { "/": 11.7, "/labs/keyboard/": 26.1 }, MARGIN = 1.1;
const LINES = Object.fromEntries(Object.entries(MEDIANS_OF_31_DECEMBER_2026_MS).map(([address, median]) => [address, Number((median * MARGIN).toFixed(1))]));
const RUNS = 5, FRAMES = 60;

const given = process.argv[2] ?? path.join(import.meta.dirname, "../dist");
const site = given.startsWith("http") ? { origin: new URL(given).origin, close() {} } : await serve(path.resolve(given));
const browser = await chromium.launch({ args: ["--use-angle=metal"] });
const costs = Object.fromEntries(Object.keys(LINES).map((address) => [address, []]));
for (let run = 0; run < RUNS; run++) for (const address of Object.keys(LINES)) {
  const page = await browser.newPage({ viewport: { width: 1151, height: 1063 } });
  await page.goto(site.origin + address);
  await page.waitForTimeout(1000);
  const tools = await page.context().newCDPSession(page);
  await tools.send("Performance.enable");
  await tools.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.mouse.move(300, 300);
  const worked = async () => (await tools.send("Performance.getMetrics")).metrics.find(({ name }) => name === "TaskDuration").value;
  const before = await worked();
  await page.evaluate((frames) => new Promise((done) => {
    let at = 0;
    const move = () => {
      dispatchEvent(new PointerEvent("pointermove", { clientX: (300 + at * 7) % 1100, clientY: 300 + (at % 60) * 5, pointerType: "mouse", bubbles: true }));
      if (++at < frames) requestAnimationFrame(move); else done();
    };
    requestAnimationFrame(move);
  }), FRAMES);
  costs[address].push(((await worked() - before) * 1000) / FRAMES);
  await page.close();
}
await browser.close();
site.close();

for (const [address, line] of Object.entries(LINES)) {
  const [least, , median, , most] = costs[address].sort((one, other) => one - other).map((cost) => Number(cost.toFixed(1)));
  console.log(`${median > line ? "warning: " : ""}${address} takes ${median} ms for each frame (${least} to ${most}), and its line is ${line} ms`);
}
