import assert from "node:assert/strict";
import { test } from "node:test";
import { focused, home, inBrowser } from "./in-browser.mjs";

test("a project of DIY Network comes when it is asked for, and Back leads to its topic", async () => {
  const [seen] = await inBrowser("chromium", ["/diy-network/#mvp/mechanical"], async (page, address) => {
    const files = [];
    page.on("request", (request) => files.push(request.url()));
    await page.goto(home + address);
    const title = page.locator("#mvp .view h2");
    await title.getByText("Maximum Value Projects").waitFor();
    const early = files.some((file) => file.includes("projects."));
    await page.locator('#mvp .view a[href="#mvp/install-a-thermostat"]').first().focus();
    await page.keyboard.press("Enter");
    await title.getByText("HVAC: Install a Programmable Thermostat").waitFor();
    const at = await page.evaluate(() => location.hash);
    const focused = await page.evaluate(() => [...document.querySelectorAll("#mvp *")].find(({ screens }) => screens).shadowRoot.activeElement?.className);
    await page.locator('#mvp button[aria-label="Back"]').click();
    await title.getByText("Maximum Value Projects").waitFor();
    return { early, at, focused, back: await page.evaluate(() => location.hash) };
  });
  assert.deepEqual(seen, { early: false, at: "#mvp/install-a-thermostat", focused: "instructions", back: "#mvp/mechanical" });
});
